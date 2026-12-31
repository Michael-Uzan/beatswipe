import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { CheckContext, CheckId, Finding } from '../../types/templates.types';
import type { DatedTrack } from './checks.utils';
import { allPairsWhere, datedTracks, songFinding, swipeAnswer, trackLabel } from './checks.utils';

type TrackPair = [DatedTrack, DatedTrack];
type GapTruth = (gap: number) => boolean | null;

function gapTruth(trueWhen: boolean, falseWhen: boolean): boolean | null {
  if (trueWhen) {
    return true;
  }

  return falseWhen ? false : null;
}

function parentTruth(gap: number): boolean | null {
  const { trueFrom, falseFrom, falseUpTo } = TEMPLATES.release.parentGap;

  return gapTruth(gap >= trueFrom, gap >= falseFrom && gap <= falseUpTo);
}

function siblingsTruth(gap: number): boolean | null {
  const { trueUpTo, falseFrom, falseUpTo } = TEMPLATES.release.siblingsGap;

  return gapTruth(gap <= trueUpTo, gap >= falseFrom && gap <= falseUpTo);
}

function pairsWithTruth(tracks: DatedTrack[], truthFor: GapTruth, truth: boolean): TrackPair[] {
  return allPairsWhere(tracks, (a, b) => truthFor(Math.abs(a.year - b.year)) === truth);
}

// When one song is in every pair of a side, another year card can take its year and block that whole answer.
function noSongInEveryPair(pairs: TrackPair[]): boolean {
  const [first] = pairs;
  if (!first) {
    return false;
  }

  return !first.some((track) => pairs.every((pair) => pair.includes(track)));
}

function gapFinding(checkId: CheckId, pair: TrackPair, truth: boolean): Finding {
  const { parentGap, siblingsGap } = TEMPLATES.release;
  const [older, newer] = [...pair].sort((a, b) => a.year - b.year) as TrackPair;
  const slots = {
    trackA: trackLabel(older),
    trackB: trackLabel(newer),
    parentGap: String(parentGap.statedYears),
    gap: String(newer.year - older.year),
    siblingsGap: String(siblingsGap.trueUpTo),
  };

  return songFinding({
    checkId,
    topic: TOPIC.releaseHistory,
    tracks: [older, newer],
    usedFacts: [FACT_KEY.year],
    answer: swipeAnswer(truth),
    slots,
  });
}

// True and false pairs are sampled apart and matched in number, so swiping True is no better than False.
function gapFindings(ctx: CheckContext, checkId: CheckId, truthFor: GapTruth): Finding[] {
  const dated = datedTracks(ctx.tracks);
  const truePairs = pairsWithTruth(dated, truthFor, true);
  const falsePairs = pairsWithTruth(dated, truthFor, false);
  if (!noSongInEveryPair(truePairs) || !noSongInEveryPair(falsePairs)) {
    return [];
  }
  const maxEach = Math.floor(TEMPLATES.maxPairsPerCheck / 2);
  const eachCount = Math.min(truePairs.length, falsePairs.length, maxEach);
  const sampled = (pairs: TrackPair[], truth: boolean): Finding[] =>
    ctx.rng
      .shuffle(pairs)
      .slice(0, eachCount)
      .map((pair) => gapFinding(checkId, pair, truth));
  const trueFindings = sampled(truePairs, true);
  const falseFindings = sampled(falsePairs, false);

  return [...trueFindings, ...falseFindings];
}

export function parentSiblings(ctx: CheckContext): Finding[] {
  const parents = gapFindings(ctx, CHECK_ID.parent, parentTruth);
  const siblings = gapFindings(ctx, CHECK_ID.siblings, siblingsTruth);

  return [...parents, ...siblings];
}
