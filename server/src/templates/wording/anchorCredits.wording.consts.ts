import { MEASURE_UNIT } from '../../consts/anchor.consts';
import type { AnchorWordingTable } from '../../types/templates.types';

const WRITERS_EXPLAINED =
  'Writers credited for {measure} in MusicBrainz: {measureValue}. {Subject}: {anchorValue} {anchorUnit}.';

export const ANCHOR_CREDITS_WORDING: AnchorWordingTable = {
  // One-way: only true "more than" swipes exist for writer counts.
  [MEASURE_UNIT.writers]: {
    more: {
      swipe: {
        prompts: [
          '{Measure} has more writers than {subject} has {anchorUnit}.',
          '{fact} Did more than {anchorValue} people write {measure}?',
        ],
        explanation: WRITERS_EXPLAINED,
      },
    },
  },
};
