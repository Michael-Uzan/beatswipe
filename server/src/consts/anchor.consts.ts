export const ANCHOR_KIND = {
  duration: 'duration',
  year: 'year',
  span: 'span',
  rate: 'rate',
  count: 'count',
  distance: 'distance',
  fact: 'fact',
} as const;

export const ANCHOR_STATUS = { draft: 'draft', approved: 'approved' } as const;

export const COMPARISON = {
  more: 'more',
  less: 'less',
  fitsTimes: 'fitsTimes',
  before: 'before',
  after: 'after',
  inside: 'inside',
  outside: 'outside',
  fact: 'fact',
} as const;

export const MEASURE_UNIT = {
  seconds: 'seconds',
  year: 'year',
  yearsOld: 'years old',
  yearsApart: 'years apart',
  bpm: 'BPM',
  writers: 'writers',
  chorusWords: 'different words in its chorus',
  wholeMinutes: 'whole minutes',
  soundMetres: 'metres of sound travel',
  walkingMetres: 'metres of walking',
} as const;

// Trusted when present, not complete (MusicBrainz credits): only "more than" and only when true.
export const ONE_WAY_UNITS: readonly string[] = [MEASURE_UNIT.writers];
