// Lower tier = shown first; clue (0) is the planted payoff nudge and is placed separately.
export const DYK_TIER = {
  anchor: 1,
  wiki: 2,
  original: 3,
  playlistLink: 4,
  maths: 5,
  chorus: 6,
  teaser: 7,
  clue: 0,
} as const;

// One of each kind per quiz: candidates sharing a kind key are shown at most once.
export const DYK_KIND = {
  linkYear: 'link:year',
  linkAlbum: 'link:album',
  linkKey: 'link:key',
  linkArtist: 'link:artist',
  mathsSound: 'maths:sound',
  mathsWalk: 'maths:walk',
} as const;

export const ARRANGE_MATHS = {
  secondsPerMinute: 60,
  secondsPerHour: 3600,
  metresPerKm: 1000,
  minTracks: 2,
  decimals: 1,
} as const;

export const CHORUS_JOINER = ' / ';

// A sentence starting like this reads fine once its subject is swapped for the song's label.
export const SUBJECT_SWAP = /^(It|The song|The single) /;

// The quoted short title inside a card label: '"Zombie" (Artist)' -> Zombie.
export const LABEL_TITLE = /^"(.*?)"/;

// A year shown in a title: 1988, 2005 or the short '88 form.
export const TITLE_YEAR = /\b(?:19|20)\d{2}\b|'\d{2}\b/g;

export const CLUE_YEARS = {
  decade: 10,
  century: 100,
  // Short years from here up read as 19xx, below as 20xx.
  shortPivot: 30,
  nineteenHundreds: 1900,
  twoThousands: 2000,
} as const;

// Final positions (0-based) that may carry the clue; the last slot is the payoff.
export const CLUE_HOST_SLOTS = [2, 3, 4] as const;

// A host whose best fact is this good (anchor, wikipedia) keeps it.
export const PROTECTED_TIER_MAX = DYK_TIER.wiki;

// Last letter of the alphabet's first half (A–M).
export const ALPHABET_HALF_END = 'm';
