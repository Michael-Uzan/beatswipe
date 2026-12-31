// Ids that need different wording (oldest vs newest, parent vs siblings) are split.
export const CHECK_ID = {
  oldest: 'oldest',
  newest: 'newest',
  orderOfThree: 'orderOfThree',
  tenYearsLater: 'tenYearsLater',
  decadeSong: 'decadeSong',
  ageAnchorLegal: 'ageAnchorLegal',
  parent: 'parent',
  siblings: 'siblings',
  generation: 'generation',
  minorMajor: 'minorMajor',
  whichKey: 'whichKey',
  runTempo: 'runTempo',
  cprTempo: 'cprTempo',
  houseTempo: 'houseTempo',
  djMix: 'djMix',
  dancefloorStops: 'dancefloorStops',
  sharedKey: 'sharedKey',
  relativeKeys: 'relativeKeys',
  tuningNote: 'tuningNote',
  manyWriters: 'manyWriters',
  footballTeamWriters: 'footballTeamWriters',
  wroteAlone: 'wroteAlone',
  sameProducer: 'sameProducer',
  sharedWriter: 'sharedWriter',
  isCover: 'isCover',
  whichIsCover: 'whichIsCover',
  basedOn: 'basedOn',
  whichChorus: 'whichChorus',
  fillBlank: 'fillBlank',
  sharedBlank: 'sharedBlank',
  wordListMention: 'wordListMention',
  longest: 'longest',
  shortest: 'shortest',
  mostPopular: 'mostPopular',
  hiddenGem: 'hiddenGem',
  popularDespiteAge: 'popularDespiteAge',
  sameAlbum: 'sameAlbum',
  artistMost: 'artistMost',
  anchorDuration: 'anchorDuration',
  anchorYear: 'anchorYear',
  anchorSpan: 'anchorSpan',
  anchorRate: 'anchorRate',
  anchorCount: 'anchorCount',
  anchorDistance: 'anchorDistance',
} as const;

export const DIFFICULTY = { obvious: 'obvious', near: 'near' } as const;

export const FACT_KEY = {
  basedOn: 'basedOn',
  writers: 'writers',
  tempo: 'tempo',
  album: 'album',
  artist: 'artist',
  year: 'year',
  key: 'key',
  length: 'length',
  chorus: 'chorus',
  rank: 'rank',
} as const;

export const SHIFT_KIND = { years: 'years', bpm: 'bpm', durationSec: 'durationSec' } as const;

export const OPTION_IDS = ['a', 'b', 'c', 'd'] as const;

// Correct counts a multi card picks from when it doesn't ask for every option.
export const MULTI_PARTIAL_COUNTS = [2, 3] as const;
