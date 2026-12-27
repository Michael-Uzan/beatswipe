import type { WordingTable } from '../../types/templates.types';

export const CREDITS_WORDING: WordingTable = {
  manyWriters: {
    swipe: {
      prompts: [
        'It took {atLeast} or more writers to make {track}.',
        '{Track} has at least {atLeast} credited writers.',
      ],
      explanation: 'MusicBrainz lists {writers} writers for {track}.',
    },
  },
  footballTeamWriters: {
    swipe: {
      prompts: [
        '{Track} had more writers than a football team has players ({players}).',
        "You could field a full football team from {track}'s writers, with subs to spare.",
      ],
      explanation: 'MusicBrainz lists {writers} writers for {track}; a team fields {players}.',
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
      explanation: '{Writer} is credited on both.',
    },
    multi: {
      prompts: ['Which two songs share a writer?', 'Pick the songs with a writer in common.'],
      explanation: '{Answer} — {writer} is credited on both.',
    },
  },
};
