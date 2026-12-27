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
        'The chorus of {track} mentions {list}: "{chorus}"',
        'Hiding in this chorus of {track} is {list}: "{chorus}"',
      ],
      explanation: 'Words from that list in it: {matches}.',
    },
    multi: {
      prompts: ['Which choruses mention {list}?', 'Pick the songs whose chorus names {list}.'],
      explanation: '{Answer}.',
    },
  },
  fewWords: {
    swipe: {
      prompts: [
        'The chorus of {track} uses fewer than {words} different words: "{chorus}"',
        'Fewer than {words} different words make up this chorus of {track}: "{chorus}"',
      ],
      explanation: 'It uses {A.chorusWords} different words.',
    },
  },
  mostLove: {
    single: {
      prompts: ['Which chorus says "{word}" the most?', 'Whose chorus is the most "{word}"-heavy?'],
      explanation: '{Answer} says "{word}" {count} times.',
    },
  },
};
