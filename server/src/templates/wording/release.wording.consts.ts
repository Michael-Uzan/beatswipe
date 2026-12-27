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
  },
  ageAnchorLegal: {
    swipe: {
      prompts: [
        '{Track} is old enough to order a drink in the US ({legalAge}).',
        'If {track} were a person, it could legally drink in the US.',
      ],
      explanation:
        '{Track} came out in {A.year}, so it is about {age} years old. The US drinking age is {legalAge}.',
    },
  },
  parent: {
    swipe: {
      prompts: [
        "{TrackA} is old enough to be {trackB}'s parent.",
        "{TrackA} could be {trackB}'s mom or dad.",
      ],
      explanation: '{TrackA} is from {A.year}, {trackB} from {B.year}.',
    },
  },
  siblings: {
    swipe: {
      prompts: [
        '{TrackA} and {trackB} could be siblings.',
        '{TrackA} and {trackB} are close enough in age to be brother and sister.',
      ],
      explanation: '{TrackA} is from {A.year}, {trackB} from {B.year}.',
    },
  },
  generation: {
    swipe: {
      prompts: [
        'If {track} were a person, it would be {generation}.',
        '{Track} was born into {generation}.',
      ],
      explanation:
        '{Track} came out in {A.year}. Pew counts {generation} as born {generationYears}.',
    },
    single: {
      prompts: [
        'If {track} were a person, which generation would it be?',
        'Which generation was {track} born into?',
      ],
      explanation: '{Track} came out in {A.year}: {answer}.',
    },
  },
};
