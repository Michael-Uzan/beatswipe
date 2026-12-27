import { TOPIC } from '@beatswipe/shared';

import { ANCHOR_KIND, MEASURE_UNIT } from '../../consts/anchor.consts';
import type { MeasureSpec } from '../../types/anchor.types';

export const DURATION: MeasureSpec = {
  kind: ANCHOR_KIND.duration,
  unit: MEASURE_UNIT.seconds,
  topic: TOPIC.songStats,
};
export const YEAR: MeasureSpec = {
  kind: ANCHOR_KIND.year,
  unit: MEASURE_UNIT.year,
  topic: TOPIC.releaseHistory,
};
export const AGE: MeasureSpec = {
  kind: ANCHOR_KIND.span,
  unit: MEASURE_UNIT.yearsOld,
  topic: TOPIC.releaseHistory,
};
export const GAP: MeasureSpec = {
  kind: ANCHOR_KIND.span,
  unit: MEASURE_UNIT.yearsApart,
  topic: TOPIC.releaseHistory,
};
export const TEMPO: MeasureSpec = {
  kind: ANCHOR_KIND.rate,
  unit: MEASURE_UNIT.bpm,
  topic: TOPIC.musicTheory,
};
export const WRITERS: MeasureSpec = {
  kind: ANCHOR_KIND.count,
  unit: MEASURE_UNIT.writers,
  topic: TOPIC.artistsCredits,
};
export const WORDS: MeasureSpec = {
  kind: ANCHOR_KIND.count,
  unit: MEASURE_UNIT.chorusWords,
  topic: TOPIC.lyrics,
};
export const MINUTES: MeasureSpec = {
  kind: ANCHOR_KIND.count,
  unit: MEASURE_UNIT.wholeMinutes,
  topic: TOPIC.songStats,
};
export const SOUND: MeasureSpec = {
  kind: ANCHOR_KIND.distance,
  unit: MEASURE_UNIT.soundMetres,
  topic: TOPIC.songStats,
};
export const WALK: MeasureSpec = {
  kind: ANCHOR_KIND.distance,
  unit: MEASURE_UNIT.walkingMetres,
  topic: TOPIC.songStats,
};
