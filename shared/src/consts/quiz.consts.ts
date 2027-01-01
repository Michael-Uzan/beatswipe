export const CARD_FORMAT = {
  swipe: 'swipe',
  single: 'single',
  multi: 'multi',
  guess: 'guess',
} as const;

export const GUESS_STATUS = {
  tryAgain: 'tryAgain',
  done: 'done',
} as const;

// What a card's extra line is, so the page can label it.
export const REVEAL_NOTE = {
  fact: 'fact',
  hint: 'hint',
  teaser: 'teaser',
} as const;

export const TOPIC = {
  musicTheory: 'MUSIC_THEORY',
  lyrics: 'LYRICS',
  releaseHistory: 'RELEASE_HISTORY',
  artistsCredits: 'ARTISTS_CREDITS',
  coversSamples: 'COVERS_SAMPLES',
  stories: 'STORIES',
  songStats: 'SONG_STATS',
} as const;

export const CARD_ORIGIN = {
  template: 'template',
  ai: 'ai',
} as const;

export const ANCHOR_WORLD = {
  theory: 'theory',
  instruments: 'instruments',
  legends: 'legends',
  screenSport: 'screenSport',
  ancient: 'ancient',
  science: 'science',
} as const;
