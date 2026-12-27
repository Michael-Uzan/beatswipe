import type { WordingTable } from '../../types/templates.types';

export const STATS_WORDING: WordingTable = {
  longest: {
    swipe: {
      prompts: ['{Track} is the longest song here.', 'No song here runs longer than {track}.'],
      explanation: '{Track} runs {value}; the longest song here runs {topValue}.',
    },
    single: {
      prompts: ['Which of these songs is the longest?', 'Which one runs the longest?'],
      explanation: '{Answer} — {topValue}. Lengths: {all.length}.',
    },
  },
  shortest: {
    swipe: {
      prompts: ['{Track} is the shortest song here.', 'No song here is over faster than {track}.'],
      explanation: '{Track} runs {value}; the shortest song here runs {topValue}.',
    },
    single: {
      prompts: ['Which of these songs is the shortest?', 'Which one is over the fastest?'],
      explanation: '{Answer} — {topValue}. Lengths: {all.length}.',
    },
  },
  mostPopular: {
    swipe: {
      prompts: [
        '{Track} is the most popular song here on Deezer.',
        "{Track} is this playlist's biggest hit on Deezer.",
      ],
      explanation: 'Deezer rank (higher = more popular): {track} {value}, the top song {topValue}.',
    },
    single: {
      prompts: ['Which of these is the most popular on Deezer?', 'Which one is the biggest hit?'],
      explanation: '{Answer}. Deezer rank (higher = more popular): {all.rank}.',
    },
  },
  hiddenGem: {
    swipe: {
      prompts: [
        '{Track} is the hidden gem here — the least popular on Deezer.',
        'Of every song here, {track} gets the fewest plays on Deezer.',
      ],
      explanation: 'Deezer rank (higher = more popular): {track} {value}, the lowest {topValue}.',
    },
    single: {
      prompts: [
        'Which of these is the hidden gem — least popular on Deezer?',
        'Which one is the deep cut?',
      ],
      explanation: '{Answer}. Deezer rank (higher = more popular): {all.rank}.',
    },
  },
  popularDespiteAge: {
    swipe: {
      prompts: [
        "{TrackA} is more popular than {trackB}, even though it's {years} years older.",
        '{years} years older and still the bigger hit: {trackA} beats {trackB} on Deezer.',
      ],
      explanation: 'Deezer rank (higher = more popular): {trackA} {A.rank}, {trackB} {B.rank}.',
    },
  },
  sameAlbum: {
    swipe: {
      prompts: [
        '{TrackA} and {trackB} are on the same album.',
        '{TrackA} and {trackB} came out together on one album.',
      ],
      explanation: 'Both are on "{album}".',
    },
  },
  titleTrack: {
    swipe: {
      prompts: ['{Track} is the title track of its album.', '{Track} gave its name to its album.'],
      explanation: '{Track} is on the album "{album}".',
    },
  },
  artistMost: {
    single: {
      prompts: ['Which artist shows up most in this playlist?', 'Who has the most songs here?'],
      explanation: '{Answer}, with {count} songs.',
    },
  },
};
