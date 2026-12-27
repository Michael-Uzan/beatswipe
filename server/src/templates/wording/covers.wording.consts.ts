import type { WordingTable } from '../../types/templates.types';

export const COVERS_WORDING: WordingTable = {
  isCover: {
    swipe: {
      prompts: ['{Track} is a cover.', "{Track} is wearing someone else's clothes — it's a cover."],
      explanation: 'MusicBrainz marks {track} as a cover version.',
    },
  },
  whichIsCover: {
    single: {
      prompts: [
        'Which of these is a cover?',
        'One of these songs first belonged to someone else. Which one?',
      ],
      explanation: '{Answer} is the cover; the others were written by the artists who sing them.',
    },
  },
  basedOn: {
    swipe: {
      prompts: [
        '{Track} is based on a song called "{original}".',
        '{Track} started life as "{original}".',
      ],
      explanation: '{Track} is based on "{A.basedOn}".',
    },
    single: {
      prompts: [
        'Which song is {track} based on?',
        '{Track} borrows from an older song. Which one?',
      ],
      explanation: '{Track} is based on "{answer}".',
    },
  },
};
