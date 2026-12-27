import { MEASURE_UNIT } from '../../consts/anchor.consts';
import type { AnchorWordingTable } from '../../types/templates.types';

const WRITERS_EXPLAINED =
  'Writers credited for {measure} in MusicBrainz: {measureValue}. {Subject}: {anchorValue} {anchorUnit}.';

const WORDS_EXPLAINED =
  'The chorus of {measure} uses {measureValue} different words; {subject}: {anchorValue} {anchorUnit}.';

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
  [MEASURE_UNIT.chorusWords]: {
    more: {
      swipe: {
        prompts: [
          'The chorus of {measure} has more different words than {subject} has {anchorUnit}.',
          '{fact} Does the chorus of {measure} use more than {anchorValue} different words?',
        ],
        explanation: WORDS_EXPLAINED,
      },
      single: {
        prompts: [
          'Which chorus has more different words than {subject} has {anchorUnit}?',
          '{fact} Which of these choruses uses more than {anchorValue} different words?',
        ],
        explanation: '{Answer}. Different words: {values}.',
      },
      multi: {
        prompts: [
          'Which choruses have more different words than {subject} has {anchorUnit}? Pick all.',
          '{fact} Pick every chorus with more than {anchorValue} different words.',
        ],
        explanation: '{Answer}. Different words: {values}.',
      },
    },
    less: {
      swipe: {
        prompts: [
          'The chorus of {measure} has fewer different words than {subject} has {anchorUnit}.',
          '{fact} Does the chorus of {measure} use fewer than {anchorValue} different words?',
        ],
        explanation: WORDS_EXPLAINED,
      },
    },
  },
};
