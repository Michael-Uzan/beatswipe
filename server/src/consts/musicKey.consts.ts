import type { KeyMode, PitchClass } from '../types/enrich.types';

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

// Display only: how musicians write each key (Bb minor, never A# minor). Key maths stays on PITCH_CLASSES.
export const KEY_SPELLING: Record<KeyMode, Record<PitchClass, string>> = {
  major: {
    C: 'C',
    'C#': 'Db',
    D: 'D',
    'D#': 'Eb',
    E: 'E',
    F: 'F',
    'F#': 'F#',
    G: 'G',
    'G#': 'Ab',
    A: 'A',
    'A#': 'Bb',
    B: 'B',
  },
  minor: {
    C: 'C',
    'C#': 'C#',
    D: 'D',
    'D#': 'Eb',
    E: 'E',
    F: 'F',
    'F#': 'F#',
    G: 'G',
    'G#': 'G#',
    A: 'A',
    'A#': 'Bb',
    B: 'B',
  },
};
