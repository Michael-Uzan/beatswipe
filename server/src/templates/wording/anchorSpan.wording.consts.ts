import { MEASURE_UNIT } from '../../consts/anchor.consts';
import type { AnchorWordingTable } from '../../types/templates.types';

const AGE_EXPLAINED = '{Measure} is {measureYears} old; {subject}: {anchorValue} years.';

const GAP_EXPLAINED = '{Measure} is {measureYears}; {subject}: {anchorValue} years.';

const TEMPO_EXPLAINED =
  '{Measure} runs at {measureValue} BPM; {subject}: {anchorValue} {anchorUnit}.';

export const ANCHOR_SPAN_WORDING: AnchorWordingTable = {
  [MEASURE_UNIT.yearsOld]: {
    more: {
      swipe: {
        prompts: [
          '{fact} {Measure} has been around longer than that.',
          '{fact} Is {measure} more than {anchorValue} years old?',
        ],
        explanation: AGE_EXPLAINED,
      },
      single: {
        prompts: [
          '{fact} Which of these songs is more than {anchorValue} years old?',
          '{fact} Which song has been around longer than that?',
        ],
        explanation: '{Answer}. Ages in years: {values}.',
      },
      multi: {
        prompts: [
          '{fact} Which of these songs are more than {anchorValue} years old? Pick all that fit.',
          '{fact} Which songs have been around longer than that? Pick all that fit.',
        ],
        explanation: '{Answer}. Ages in years: {values}.',
      },
    },
    less: {
      swipe: {
        prompts: [
          '{fact} {Measure} is younger than that.',
          '{fact} Is {measure} less than {anchorValue} years old?',
        ],
        explanation: AGE_EXPLAINED,
      },
    },
  },
  [MEASURE_UNIT.yearsApart]: {
    more: {
      swipe: {
        prompts: [
          '{fact} Is {measure} bigger than that?',
          '{fact} {Measure} is more than {anchorValue} years.',
        ],
        explanation: GAP_EXPLAINED,
      },
    },
    less: {
      swipe: {
        prompts: [
          '{fact} Is {measure} smaller than that?',
          '{fact} {Measure} is less than {anchorValue} years.',
        ],
        explanation: GAP_EXPLAINED,
      },
    },
  },
  [MEASURE_UNIT.bpm]: {
    inside: {
      swipe: {
        prompts: [
          '{fact} {Measure} beats right inside that range.',
          '{fact} Could you keep that pace to {measure}?',
        ],
        explanation: TEMPO_EXPLAINED,
      },
      single: {
        prompts: [
          '{fact} Which song keeps that pace?',
          '{fact} Which of these songs fits that range?',
        ],
        explanation: '{Answer}. Tempos in BPM: {values}.',
      },
      multi: {
        prompts: [
          '{fact} Which songs keep that pace? Pick all that fit.',
          '{fact} Which of these songs sit inside that range? Pick all that fit.',
        ],
        explanation: '{Answer}. Tempos in BPM: {values}.',
      },
    },
    outside: {
      swipe: {
        prompts: [
          '{fact} {Measure} is outside that range.',
          '{fact} Would {measure} throw that pace off?',
        ],
        explanation: TEMPO_EXPLAINED,
      },
    },
    more: {
      swipe: {
        prompts: ['{fact} {Measure} is faster than that.', '{fact} Does {measure} beat faster?'],
        explanation: TEMPO_EXPLAINED,
      },
      single: {
        prompts: [
          '{fact} Which song beats faster than that?',
          '{fact} Which of these songs is quicker?',
        ],
        explanation: '{Answer}. Tempos in BPM: {values}.',
      },
      multi: {
        prompts: [
          '{fact} Which songs beat faster than that? Pick all that fit.',
          '{fact} Which songs are quicker? Pick all that fit.',
        ],
        explanation: '{Answer}. Tempos in BPM: {values}.',
      },
    },
    less: {
      swipe: {
        prompts: ['{fact} {Measure} is slower than that.', '{fact} Does {measure} beat slower?'],
        explanation: TEMPO_EXPLAINED,
      },
    },
  },
};
