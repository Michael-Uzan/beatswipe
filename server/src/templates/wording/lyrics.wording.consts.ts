import type { WordingTable } from '../../types/templates.types';

export const LYRICS_WORDING: WordingTable = {
  whichChorus: {
    swipe: {
      prompts: ['This is the chorus of {track}: "{chorus}"', '"{chorus}" — that\'s {track}.'],
      explanation: 'That chorus belongs to {owner}.',
    },
    single: {
      prompts: ['Which song has this chorus? "{chorus}"', '"{chorus}" — whose chorus is it?'],
      explanation: "It's {answer}.",
    },
  },
  fillBlank: {
    single: {
      prompts: [
        'Fill the blank in {track}: "{blanked}"',
        'Which word is missing from {track}? "{blanked}"',
      ],
      explanation: 'The missing word is "{answer}".',
    },
  },
  sharedBlank: {
    single: {
      prompts: [
        'One word fills every blank:\n{choruses}',
        'Which word is missing from all of these?\n{choruses}',
      ],
      explanation: '"{answer}" fits every one.',
    },
  },
  wordListMention: {
    swipe: {
      prompts: [
        'One word is hidden in this chorus of {track}: "{blanked}". Is it {list}?',
        '{Track}, with one word hidden: "{blanked}". The hidden word is {list}.',
      ],
      explanation: 'The hidden word is "{word}".',
    },
  },
};
