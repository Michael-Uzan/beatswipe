import type { WordingTable } from '../../types/templates.types';

export const CREDITS_WORDING: WordingTable = {
  manyWriters: {
    swipe: {
      prompts: [
        'It took {atLeast} or more writers to make {track}.',
        '{Track} has at least {atLeast} credited writers.',
      ],
      explanation: 'MusicBrainz lists {count} writers for {track}: {names}.',
    },
  },
  footballTeamWriters: {
    swipe: {
      prompts: [
        '{Track} had more writers than a football team has players ({players}).',
        "You could field a full football team from {track}'s writers, with subs to spare.",
      ],
      explanation:
        'MusicBrainz lists {count} writers for {track}: {names}; a team fields {players}.',
    },
  },
  wroteAlone: {
    swipe: {
      prompts: ['One person wrote {track} all alone.', '{Track} was written by its singer, solo.'],
      explanation: 'MusicBrainz lists one writer for {track}: {A.writerNames}.',
    },
  },
  sameProducer: {
    swipe: {
      prompts: [
        'The same producer worked on {trackA} and {trackB}.',
        '{TrackA} and {trackB} share a producer.',
      ],
      explanation: '{Producer} produced both.',
    },
  },
  sharedWriter: {
    swipe: {
      prompts: [
        '{TrackA} and {trackB} share a writer.',
        'Someone helped write both {trackA} and {trackB}.',
      ],
      explanation: '{Credit}',
    },
    multi: {
      prompts: ['Which two songs share a writer?', 'Pick the songs with a writer in common.'],
      explanation: '{Answer} — {credit}',
    },
  },
};

// Stands for the names past the ones listed.
export const MORE_WRITERS = '{count} more';

export const SHARED_WRITER_LINE = {
  singerAlone: '{singer} wrote both.',
  singerWith: '{singer} wrote both, with {names}.',
  one: '{names} is credited on both.',
  many: '{names} are credited on both.',
} as const;
