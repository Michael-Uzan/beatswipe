import { MEASURE_UNIT } from '../../consts/anchor.consts';
import type { AnchorWordingTable } from '../../types/templates.types';

const LENGTH_EXPLAINED = '{Measure} runs {measureValue}; {subject}: {anchorValue}.';

const YEAR_EXPLAINED = '{Measure} came out in {measureValue}; {subject}: {anchorValue}.';

export const ANCHOR_LENGTH_WORDING: AnchorWordingTable = {
  [MEASURE_UNIT.seconds]: {
    more: {
      swipe: {
        prompts: ['{fact} Does {measure} last longer than that?', '{fact} {Measure} runs longer.'],
        explanation: LENGTH_EXPLAINED,
      },
      single: {
        prompts: [
          '{fact} Which of these songs lasts longer than that?',
          '{fact} Which song outlasts {subject}?',
        ],
        explanation: '{Answer}. Lengths: {values}; {subject}: {anchorValue}.',
      },
      multi: {
        prompts: [
          '{fact} Which of these songs last longer than that? Pick all.',
          '{fact} Pick every song that outlasts {subject}.',
        ],
        explanation: '{Answer}. Lengths: {values}; {subject}: {anchorValue}.',
      },
    },
    less: {
      swipe: {
        prompts: ['{fact} Is {measure} shorter than that?', '{fact} {Measure} is over sooner.'],
        explanation: LENGTH_EXPLAINED,
      },
    },
    fitsTimes: {
      swipe: {
        prompts: [
          '{fact} Could you fit {subject} {n} times into {measure}?',
          '{fact} {Measure} is long enough for {subject} {n} times in a row.',
        ],
        explanation: '{Measure} runs {measureValue}, enough for {n} × {anchorValue}.',
      },
    },
    fact: {
      swipe: {
        prompts: ['True or false, while {measure} plays: {fact}', '{fact} Fact or fake?'],
        explanation: 'That statement is {verdict}.',
      },
    },
  },
  [MEASURE_UNIT.year]: {
    before: {
      swipe: {
        prompts: [
          '{fact} {Measure} came out before that.',
          '{fact} Is {measure} older than {subject}?',
        ],
        explanation: YEAR_EXPLAINED,
      },
      single: {
        prompts: [
          '{fact} Which of these songs is older than {subject}?',
          '{fact} Which song came out before that?',
        ],
        explanation: '{Answer}. Years: {values}; {subject}: {anchorValue}.',
      },
      multi: {
        prompts: [
          '{fact} Which of these songs are older than {subject}? Pick all.',
          '{fact} Pick every song released before that.',
        ],
        explanation: '{Answer}. Years: {values}; {subject}: {anchorValue}.',
      },
    },
    after: {
      swipe: {
        prompts: [
          '{fact} {Measure} came out after that.',
          '{fact} Is {measure} younger than {subject}?',
        ],
        explanation: YEAR_EXPLAINED,
      },
    },
  },
};
