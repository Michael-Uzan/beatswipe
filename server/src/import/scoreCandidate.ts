import { MATCH } from '../config/match.config';
import { FEAT_GROUP_PATTERN, VERSION_MARKERS } from '../consts/match.consts';
import type { DeezerTrack } from '../types/deezer.types';
import type { ScoredTrack, WantedTrack } from '../types/match.types';
import { similarity } from '../utils/similarity.utils';
import { normalizeForCompare } from '../utils/text.utils';
import { splitArtistCredit } from '../utils/artist.utils';

function titleScore(wanted: WantedTrack, candidate: DeezerTrack): number {
  return Math.max(
    similarity(wanted.title, candidate.titleShort),
    similarity(wanted.title, candidate.title),
    similarity(wanted.title, candidate.titleShort.replace(FEAT_GROUP_PATTERN, '')),
  );
}

function artistScore(wanted: WantedTrack, candidate: DeezerTrack): number {
  const scores = splitArtistCredit(wanted.artist).map((part) => similarity(part, candidate.artist));

  return Math.max(...scores);
}

function durationScore(wanted: WantedTrack, candidate: DeezerTrack): number {
  if (wanted.durationSec === 0) {
    return 0.5;
  }
  const gap = Math.abs(wanted.durationSec - candidate.durationSec);
  if (gap <= MATCH.durationToleranceSec) {
    return 1;
  }
  const fadeSec = MATCH.durationZeroAtSec - MATCH.durationToleranceSec;

  return Math.max(0, 1 - (gap - MATCH.durationToleranceSec) / fadeSec);
}

function hasMarker(text: string, marker: string): boolean {
  return ` ${normalizeForCompare(text)} `.includes(` ${marker} `);
}

function isUnwantedVersion(wanted: WantedTrack, candidate: DeezerTrack): boolean {
  // The band Live is not a live version: the artist only counts when the wanted artist lacks the word.
  return VERSION_MARKERS.some((marker) => {
    const inArtist = hasMarker(candidate.artist, marker) && !hasMarker(wanted.artist, marker);
    const onCandidate = hasMarker(candidate.title, marker) || inArtist;

    return onCandidate && !hasMarker(wanted.title, marker);
  });
}

export function scoreCandidate(wanted: WantedTrack, candidate: DeezerTrack): number {
  const { weights } = MATCH;
  const weighted =
    weights.title * titleScore(wanted, candidate) +
    weights.artist * artistScore(wanted, candidate) +
    weights.duration * durationScore(wanted, candidate);
  const penalty = isUnwantedVersion(wanted, candidate) ? MATCH.versionPenalty : 0;
  // A perfect title and duration must not carry a stranger's name over the line.
  if (artistScore(wanted, candidate) < MATCH.minArtistScore) {
    return 0;
  }
  const score = Math.max(0, weighted - penalty);

  return Math.round(score * 1000) / 1000;
}

export function pickBest(wanted: WantedTrack, candidates: DeezerTrack[]): ScoredTrack | null {
  let best: ScoredTrack | null = null;
  for (const track of candidates) {
    const score = scoreCandidate(wanted, track);
    const beats =
      !best || score > best.score || (score === best.score && track.rank > best.track.rank);
    if (beats) {
      best = { track, score };
    }
  }

  return best && best.score >= MATCH.minScore ? best : null;
}
