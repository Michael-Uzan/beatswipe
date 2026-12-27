import type { Topic } from '@beatswipe/shared';
import type { z } from 'zod';

import type { ANCHOR_KIND, COMPARISON, MEASURE_UNIT } from '../consts/anchor.consts';
import type { anchorSchema } from '../schemas/anchor.schemas';

export type Anchor = z.infer<typeof anchorSchema>;

export type AnchorKind = (typeof ANCHOR_KIND)[keyof typeof ANCHOR_KIND];

export type Comparison = (typeof COMPARISON)[keyof typeof COMPARISON];

export type MeasureUnit = (typeof MEASURE_UNIT)[keyof typeof MEASURE_UNIT];

// A song-side number of the same kind as an anchor ("Track 3 is 4:12", "this whole playlist").
export interface Measure {
  kind: AnchorKind;
  unit: MeasureUnit;
  value: number;
  label: string;
  perTrack: boolean;
  trackNumbers: number[];
  trackIsrcs: string[];
  topic: Topic;
}

export interface MeasureSpec {
  kind: AnchorKind;
  unit: MeasureUnit;
  topic: Topic;
}
