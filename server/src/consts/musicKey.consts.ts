// One spelling per key (sharps only), so "Bb" and "A#" are the same key everywhere.
export const PITCH_CLASSES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

export const MUSIC_INTERVAL = {
  octave: 12,
  fifth: 7,
  relativeMajor: 3,
} as const;

// Camelot wheel: C major sits at 8B, each step clockwise is a fifth up.
export const CAMELOT = {
  numberOfC: 8,
  wheelSize: 12,
  minorLetter: 'A',
  majorLetter: 'B',
} as const;
