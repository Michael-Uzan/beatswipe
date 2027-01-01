import type { WordingTable } from '../../types/templates.types';

export const LYRICS_WORDING: WordingTable = {
  whichChorus: {
    swipe: {
      prompts: [
        'These are chorus lyrics of {track}: "{chorus}"',
        'Chorus lyrics: "{chorus}". They are from {track}.',
      ],
      explanation: 'Those chorus lyrics are from {owner}.',
    },
    single: {
      prompts: [
        'Which song has these chorus lyrics? "{chorus}"',
        'Chorus lyrics: "{chorus}". Which song are they from?',
      ],
      explanation: "It's {answer}.",
    },
  },
  fillBlank: {
    single: {
      prompts: [
        'Fill the blank in the chorus lyrics of {track}: "{blanked}"',
        'Which word is missing from the chorus lyrics of {track}? "{blanked}"',
      ],
      explanation: 'The missing word is "{answer}".',
    },
  },
  sharedBlank: {
    single: {
      prompts: [
        'One word fills every blank in these chorus lyrics:\n{choruses}',
        'Which word is missing from all of these chorus lyrics?\n{choruses}',
      ],
      explanation: '"{answer}" fits every one.',
    },
  },
  wordListMention: {
    swipe: {
      prompts: [
        'One word is hidden in these chorus lyrics of {track}: "{blanked}". Is it {list}?',
        'Chorus lyrics of {track}, with one word hidden: "{blanked}". The hidden word is {list}.',
      ],
      explanation: 'The hidden word is "{word}".',
    },
  },
};
