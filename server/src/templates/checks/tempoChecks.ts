import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type {
  CardAnswer,
  CheckContext,
  CheckId,
  Finding,
  QuizTrack,
} from '../../types/templates.types';
import { camelotCompatible } from '../../utils/musicKey.utils';
import {
  pickManyWhere,
  samplePairs,
  shownTracks,
  songFinding,
  swipeAnswer,
  trackLabel,
} from './checks.utils';

interface TempoTrack extends QuizTrack {
  bpm: number;
}

interface BpmRange {
  min: number;
  max: number;
}

const PERCENT = 100;

function tempoTracks(tracks: QuizTrack[]): TempoTrack[] {
  return tracks.filter((track): track is TempoTrack => track.bpm !== null);
}

function tempoFinding(
  checkId: CheckId,
  tracks: QuizTrack[],
  answer: CardAnswer,
  slots: Record<string, string>,
): Finding {
  return songFinding({
    checkId,
    topic: TOPIC.musicTheory,
    tracks,
    answer,
    slots,
    usedFacts: [FACT_KEY.tempo],
  });
}

// Clearly inside → true, clearly outside → false, near an edge → no card.
function rangeTruth(bpm: number, range: BpmRange, margin: number): boolean | null {
  if (bpm >= range.min + margin && bpm <= range.max - margin) {
    return true;
  }
  const outside = bpm <= range.min - margin || bpm >= range.max + margin;

  return outside ? false : null;
}

function rangeSlots(range: BpmRange): Record<string, string> {
  return { min: String(range.min), max: String(range.max) };
}

function singleTempoCheck(
  ctx: CheckContext,
  checkId: CheckId,
  truthOf: (bpm: number) => boolean | null,
  limits: Record<string, string>,
): Finding[] {
  return tempoTracks(ctx.tracks).flatMap((track) => {
    const truth = truthOf(track.bpm);
    const slots = { ...limits, track: trackLabel(track), bpm: String(track.bpm) };

    return truth === null ? [] : [tempoFinding(checkId, [track], swipeAnswer(truth), slots)];
  });
}

function runTruth(bpm: number): boolean | null {
  const { runAbove } = TEMPLATES.bpm;

  return Math.abs(bpm - runAbove) <= TEMPLATES.margins.runBpm ? null : bpm > runAbove;
}

// Songs inside the margin are neither right nor wrong, so they are never options.
function runTempoMulti(ctx: CheckContext, limits: Record<string, string>): Finding[] {
  const clear = tempoTracks(ctx.tracks).filter((track) => runTruth(track.bpm) !== null);
  const answer = pickManyWhere(clear, (track) => runTruth(track.bpm) === true, ctx.rng);

  return answer
    ? [tempoFinding(CHECK_ID.runTempo, shownTracks(clear, answer), answer, limits)]
    : [];
}

export function runTempo(ctx: CheckContext): Finding[] {
  const limits = { above: String(TEMPLATES.bpm.runAbove) };
  const swipes = singleTempoCheck(ctx, CHECK_ID.runTempo, runTruth, limits);

  return [...swipes, ...runTempoMulti(ctx, limits)];
}

export function cprTempo(ctx: CheckContext): Finding[] {
  return singleTempoCheck(
    ctx,
    CHECK_ID.cprTempo,
    (bpm) => rangeTruth(bpm, TEMPLATES.bpm.cpr, TEMPLATES.margins.bpm),
    rangeSlots(TEMPLATES.bpm.cpr),
  );
}

export function houseTempo(ctx: CheckContext): Finding[] {
  return singleTempoCheck(
    ctx,
    CHECK_ID.houseTempo,
    (bpm) => rangeTruth(bpm, TEMPLATES.bpm.house, TEMPLATES.margins.bpm),
    rangeSlots(TEMPLATES.bpm.house),
  );
}

// Gap measured against the slower song, so the bigger of the two readings.
function gapPercent(a: TempoTrack, b: TempoTrack): number {
  return (Math.abs(a.bpm - b.bpm) / Math.min(a.bpm, b.bpm)) * PERCENT;
}

function pairTempoCheck(
  ctx: CheckContext,
  checkId: CheckId,
  tracks: TempoTrack[],
  truthOf: (a: TempoTrack, b: TempoTrack) => boolean | null,
  extraSlots: Record<string, string> = {},
): Finding[] {
  return samplePairs(tracks, ctx.rng).flatMap(([a, b]) => {
    const truth = truthOf(a, b);
    const slots = { ...extraSlots, trackA: trackLabel(a), trackB: trackLabel(b) };

    return truth === null ? [] : [tempoFinding(checkId, [a, b], swipeAnswer(truth), slots)];
  });
}

export function djMix(ctx: CheckContext): Finding[] {
  const { djMixSmoothPct, djMixFalsePct } = TEMPLATES.margins;
  const keyed = tempoTracks(ctx.tracks).filter((track) => track.key !== null);

  return pairTempoCheck(
    ctx,
    CHECK_ID.djMix,
    keyed,
    (a, b) => {
      const gap = gapPercent(a, b);
      const compatible = a.key !== null && b.key !== null && camelotCompatible(a.key, b.key);
      if (gap <= djMixSmoothPct && compatible) {
        return true;
      }

      return gap >= djMixFalsePct || !compatible ? false : null;
    },
    { smoothPct: String(djMixSmoothPct) },
  );
}

export function dancefloorStops(ctx: CheckContext): Finding[] {
  const { dancefloorStopPct, dancefloorFalsePct } = TEMPLATES.margins;

  return pairTempoCheck(ctx, CHECK_ID.dancefloorStops, tempoTracks(ctx.tracks), (a, b) => {
    const gap = gapPercent(a, b);
    if (gap >= dancefloorStopPct) {
      return true;
    }

    return gap <= dancefloorFalsePct ? false : null;
  });
}
