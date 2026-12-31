import type { WordingTable } from '../../types/templates.types';

export const RELEASE_WORDING: WordingTable = {
  oldest: {
    swipe: {
      prompts: [
        '{Track} is the oldest song in this playlist.',
        'Nothing here is older than {track}.',
        '{Track} has been around longer than every other song here.',
      ],
      explanation: '{Track} came out in {value}; the oldest song here is from {topValue}.',
    },
    single: {
      prompts: ['Which of these songs is the oldest?', 'Which one came out first?'],
      explanation: '{Answer} — released in {topValue}. Years: {all.year}.',
    },
  },
  newest: {
    swipe: {
      prompts: [
        '{Track} is the newest song in this playlist.',
        'Nothing here is fresher than {track}.',
        'Every other song here came out before {track}.',
      ],
      explanation: '{Track} came out in {value}; the newest song here is from {topValue}.',
    },
    single: {
      prompts: ['Which of these songs is the newest?', 'Which one came out last?'],
      explanation: '{Answer} — released in {topValue}. Years: {all.year}.',
    },
  },
  orderOfThree: {
    single: {
      prompts: [
        'Put {track1}, {track2} and {track3} in release order, oldest first.',
        'Oldest to newest: which order is right for {track1}, {track2} and {track3}?',
      ],
      explanation: '{Answer}. Years: {all.year}.',
    },
  },
  tenYearsLater: {
    swipe: {
      prompts: [
        'Even {years} years later, {trackA} would still come out before {trackB}.',
        'Push {trackA} back {years} years and it still beats {trackB} to the shelves.',
      ],
      explanation: '{TrackA} is from {A.year}, {trackB} from {B.year}.',
    },
  },
  decadeSong: {
    swipe: {
      prompts: ['{Track} is a {decade} song.', '{Track} came out in the {decade}.'],
      explanation: '{Track} came out in {A.year}.',
    },
    multi: {
      prompts: [
        'Which of these came out in the {decade}? Pick all that fit.',
        'Which are {decade} songs? Pick all that fit.',
      ],
      explanation: '{Answer}. Years: {all.year}.',
    },
  },
  ageAnchorLegal: {
    swipe: {
      prompts: [
        '{Track} is old enough to order a drink in the US ({legalAge}).',
        'The US drinking age is {legalAge}. If {track} were a person, could it legally drink there?',
      ],
      explanation: '{Track} {ageClause}. The US drinking age is {legalAge}.',
    },
  },
  parent: {
    swipe: {
      prompts: [
        "Say a parent is at least {parentGap} years older than their child. Is {trackA} old enough to be {trackB}'s parent?",
        '{TrackA} is at least {parentGap} years older than {trackB}, old enough to be its mom or dad.',
      ],
      explanation: '{TrackA} is from {A.year}, {trackB} from {B.year}: {gap} years apart.',
    },
  },
  siblings: {
    swipe: {
      prompts: [
        'Count siblings as at most {siblingsGap} years apart. Could {trackA} and {trackB} be siblings?',
        '{TrackA} and {trackB} are no more than {siblingsGap} years apart, close enough to be brother and sister.',
      ],
      explanation: '{TrackA} is from {A.year}, {trackB} from {B.year}.',
    },
  },
  generation: {
    swipe: {
      prompts: [
        'Pew defines {generation} as born {generationYears}. If {track} were a person, would it be one?',
        '{generation}: born {generationYears}. Was {track} born into that generation?',
      ],
      explanation:
        '{Track} came out in {A.year}. Pew counts {generation} as born {generationYears}.',
    },
    single: {
      prompts: [
        'Pew generations by birth year: {generationYears}. If {track} were a person, which generation would it be?',
        'By birth year: {generationYears}. Which generation was {track} born into?',
      ],
      explanation: '{Track} came out in {A.year}: {answer}.',
    },
  },
};
