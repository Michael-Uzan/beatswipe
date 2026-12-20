import { type ImportedVideo, MATCH_VIA, type MatchedTrack, type MatchVia } from '@beatswipe/shared';

import { splitArtistCredit } from '../../src/utils/artist.utils';
import { baseTitle, normalizeForCompare } from '../../src/utils/text.utils';
import type { Label, MatchMiss, MatchScore } from './importEval.types';

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 1000;
}

function isCorrect(track: MatchedTrack, label: Label): boolean {
  if (label.acceptIsrcs) {
    return label.acceptIsrcs.includes(track.isrc);
  }
  const titleOk = baseTitle(track.title) === baseTitle(label.title);
  const artist = normalizeForCompare(track.artist);
  const artistOk = splitArtistCredit(label.artist).some(
    (part) => normalizeForCompare(part) === artist,
  );

  return titleOk && artistOk;
}

function emptyByVia(): Record<MatchVia, { count: number; correct: number }> {
  const entries = Object.values(MATCH_VIA).map((via) => [via, { count: 0, correct: 0 }]);

  return Object.fromEntries(entries) as Record<MatchVia, { count: number; correct: number }>;
}

// Playlists share videos; each one counts once.
function songsWithLabels(results: ImportedVideo[], labels: Label[]) {
  const labelById = new Map(labels.map((label) => [label.videoId, label]));
  const byId = new Map(results.map((result) => [result.videoId, result]));

  return [...byId.values()].flatMap((result) => {
    const label = labelById.get(result.videoId);

    return label?.isSong ? [{ result, label }] : [];
  });
}

export function scoreMatch(results: ImportedVideo[], labels: Label[]): MatchScore {
  const byVia = emptyByVia();
  const misses: MatchMiss[] = [];
  let songsOnDeezer = 0;
  let matched = 0;
  let correct = 0;
  let unmatched = 0;
  let offCatalogMatched = 0;
  for (const { result, label } of songsWithLabels(results, labels)) {
    const onDeezer = label.onDeezer !== false;
    const { track, via } = result.match;
    const ok = track !== null && onDeezer && isCorrect(track, label);
    songsOnDeezer += onDeezer ? 1 : 0;
    unmatched += onDeezer && track === null ? 1 : 0;
    offCatalogMatched += !onDeezer && track !== null ? 1 : 0;
    if (track && via) {
      matched += 1;
      correct += ok ? 1 : 0;
      byVia[via].count += 1;
      byVia[via].correct += ok ? 1 : 0;
    }
    if (!ok && (onDeezer || track !== null)) {
      misses.push({
        videoId: result.videoId,
        got: track,
        expected: { artist: label.artist, title: label.title },
      });
    }
  }
  const score = {
    songsOnDeezer,
    matchAccuracy: ratio(correct, songsOnDeezer),
    falseMatchRate: ratio(matched - correct, matched),
    unmatchedRate: ratio(unmatched, songsOnDeezer),
    offCatalogMatched,
    byVia,
    misses,
  };

  return score;
}
