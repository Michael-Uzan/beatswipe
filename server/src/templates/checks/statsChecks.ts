import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { CheckContext, CheckId, Finding, QuizTrack } from '../../types/templates.types';
import { formatDuration } from '../../utils/duration.utils';
import { formatNumber } from '../../utils/number.utils';
import type { DatedTrack } from './checks.utils';
import { datedTracks, pairsWhere, songFinding, swipeAnswer, trackLabel } from './checks.utils';
import { isReissueTagged } from '../reissue';
import { fillSlots } from '../render/fillSlots';
import { TOP_SONG_WORDING } from '../wording/stats.wording.consts';
import { extremeFindings } from './extremeFindings';

// Deezer rank 0 means "no data", not "nobody listens"; a re-recording's rank is not the song's.
function rankedTracks(tracks: QuizTrack[]): QuizTrack[] {
  return tracks.filter((track) => track.rank > 0 && !isReissueTagged(track.title, track.album));
}

function clearlyAhead(higher: number, lower: number): boolean {
  return higher >= lower * (1 + TEMPLATES.margins.rankRatio);
}

export function longestShortest(ctx: CheckContext): Finding[] {
  // A 0 length is "unknown"; a longest/shortest claim needs every song's real length.
  if (ctx.tracks.some((track) => track.durationSec <= 0)) {
    return [];
  }
  const longestFirst = [...ctx.tracks].sort((a, b) => b.durationSec - a.durationSec);
  const gap = TEMPLATES.margins.longestGapSec;
  const shared = {
    topic: TOPIC.songStats,
    usedFacts: [],
    valueOf: (track: QuizTrack): string => formatDuration(track.durationSec),
    topLabel: TOP_SONG_WORDING.itself,
    topText: (top: QuizTrack): string =>
      fillSlots(TOP_SONG_WORDING.named, {
        track: trackLabel(top),
        value: formatDuration(top.durationSec),
      }),
  };
  const longest = extremeFindings(
    {
      ...shared,
      checkId: CHECK_ID.longest,
      sorted: longestFirst,
      clearWinner: (top, next) => top.durationSec - next.durationSec >= gap,
    },
    ctx.rng,
  );
  const shortest = extremeFindings(
    {
      ...shared,
      checkId: CHECK_ID.shortest,
      sorted: [...longestFirst].reverse(),
      clearWinner: (top, next) => next.durationSec - top.durationSec >= gap,
    },
    ctx.rng,
  );

  return [...longest, ...shortest];
}

function rankExtreme(ctx: CheckContext, checkId: CheckId, mostFirst: boolean): Finding[] {
  const ranked = rankedTracks(ctx.tracks);
  // "Most popular here" covers the whole playlist: skip it when any song had to be left out.
  if (ranked.length < ctx.tracks.length) {
    return [];
  }
  const sorted = ranked.sort((a, b) => (mostFirst ? b.rank - a.rank : a.rank - b.rank));
  const clearWinner = (top: QuizTrack, next: QuizTrack): boolean =>
    mostFirst ? clearlyAhead(top.rank, next.rank) : clearlyAhead(next.rank, top.rank);

  return extremeFindings(
    {
      checkId,
      topic: TOPIC.songStats,
      usedFacts: [],
      sorted,
      clearWinner,
      valueOf: (track) => formatNumber(track.rank),
      topLabel: 'here',
    },
    ctx.rng,
  );
}

export function mostPopular(ctx: CheckContext): Finding[] {
  return rankExtreme(ctx, CHECK_ID.mostPopular, true);
}

export function hiddenGem(ctx: CheckContext): Finding[] {
  return rankExtreme(ctx, CHECK_ID.hiddenGem, false);
}

// "Track A is more popular than Track B even though it's N years older" — A is always the older one.
export function popularDespiteAge(ctx: CheckContext): Finding[] {
  const minYears = TEMPLATES.release.laterYears;
  const tracks = rankedTracks(datedTracks(ctx.tracks)) as DatedTrack[];
  const keep = (a: DatedTrack, b: DatedTrack): boolean =>
    Math.abs(a.year - b.year) >= minYears &&
    (clearlyAhead(a.rank, b.rank) || clearlyAhead(b.rank, a.rank));

  return pairsWhere(tracks, keep, ctx.rng).map((pair) => {
    const [older, newer] = [...pair].sort((a, b) => a.year - b.year) as [DatedTrack, DatedTrack];
    const slots = {
      trackA: trackLabel(older),
      trackB: trackLabel(newer),
      years: String(newer.year - older.year),
    };

    return songFinding({
      checkId: CHECK_ID.popularDespiteAge,
      topic: TOPIC.songStats,
      tracks: [older, newer],
      answer: swipeAnswer(older.rank > newer.rank),
      slots,
      usedFacts: [FACT_KEY.year],
    });
  });
}
