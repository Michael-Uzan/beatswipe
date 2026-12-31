import { MEASURE_UNIT } from '../../consts/anchor.consts';
import type { AnchorWordingTable } from '../../types/templates.types';

const MINUTES_EXPLAINED =
  '{Measure} has {measureValue} whole minutes; {subject}: {anchorValue} {anchorUnit}.';

const SOUND_EXPLAINED =
  'During {measure}, sound travels about {measureValue}; {subject}: {anchorValue}.';

const WALK_EXPLAINED =
  'Walking at an easy pace through {measure}, you cover about {measureValue}; {subject}: {anchorValue}.';

export const ANCHOR_DISTANCE_WORDING: AnchorWordingTable = {
  [MEASURE_UNIT.wholeMinutes]: {
    more: {
      swipe: {
        prompts: [
          '{Measure} lasts more whole minutes than {subject} has {anchorUnit}.',
          '{fact} Does {measure} last more than {anchorValue} full minutes?',
        ],
        explanation: MINUTES_EXPLAINED,
      },
      single: {
        prompts: [
          'Which song lasts more whole minutes than {subject} has {anchorUnit}?',
          '{fact} Which of these songs runs more than {anchorValue} full minutes?',
        ],
        explanation: '{Answer}. Whole minutes: {values}.',
      },
      multi: {
        prompts: [
          'Which songs last more whole minutes than {subject} has {anchorUnit}? Pick all that fit.',
          '{fact} Which songs run more than {anchorValue} full minutes? Pick all that fit.',
        ],
        explanation: '{Answer}. Whole minutes: {values}.',
      },
    },
    less: {
      swipe: {
        prompts: [
          '{Measure} lasts fewer whole minutes than {subject} has {anchorUnit}.',
          '{fact} Is {measure} under {anchorValue} full minutes?',
        ],
        explanation: MINUTES_EXPLAINED,
      },
    },
  },
  [MEASURE_UNIT.soundMetres]: {
    more: {
      swipe: {
        prompts: [
          '{fact} While {measure} plays, sound travels farther than that.',
          '{fact} Could sound cover {subject} while {measure} plays?',
        ],
        explanation: SOUND_EXPLAINED,
      },
      single: {
        prompts: [
          '{fact} During which song could sound travel farther than that?',
          '{fact} Which song lasts long enough for sound to cover {subject}?',
        ],
        explanation: '{Answer}. Sound travel per song: {values}.',
      },
      multi: {
        prompts: [
          '{fact} During which songs could sound travel farther than that? Pick all that fit.',
          '{fact} Which songs are long enough for sound to cover {subject}? Pick all that fit.',
        ],
        explanation: '{Answer}. Sound travel per song: {values}.',
      },
    },
    less: {
      swipe: {
        prompts: [
          '{fact} While {measure} plays, sound travels less than that.',
          '{fact} Would sound fall short of {subject} while {measure} plays?',
        ],
        explanation: SOUND_EXPLAINED,
      },
    },
  },
  [MEASURE_UNIT.walkingMetres]: {
    more: {
      swipe: {
        prompts: [
          '{fact} Walking through {measure}, you would cover more ground than that.',
          '{fact} Could you walk {subject} during {measure}?',
        ],
        explanation: WALK_EXPLAINED,
      },
      single: {
        prompts: [
          '{fact} During which song could you walk farther than that?',
          '{fact} Which song is long enough to walk {subject}?',
        ],
        explanation: '{Answer}. Walking distance per song: {values}.',
      },
      multi: {
        prompts: [
          '{fact} During which songs could you walk farther than that? Pick all that fit.',
          '{fact} Which songs are long enough to walk {subject}? Pick all that fit.',
        ],
        explanation: '{Answer}. Walking distance per song: {values}.',
      },
    },
    less: {
      swipe: {
        prompts: [
          '{fact} Walking through {measure}, you would cover less ground than that.',
          '{fact} Would you fall short of {subject} walking through {measure}?',
        ],
        explanation: WALK_EXPLAINED,
      },
    },
  },
};
