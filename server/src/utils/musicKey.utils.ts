import { KEY_MODE } from '../consts/enrich.consts';
import { CAMELOT, KEY_SPELLING, MUSIC_INTERVAL, PITCH_CLASSES } from '../consts/musicKey.consts';
import type { MusicalKey } from '../types/enrich.types';

function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

export function semitoneOf(tonic: string): number {
  return PITCH_CLASSES.indexOf(tonic as (typeof PITCH_CLASSES)[number]);
}

export function sameKey(a: MusicalKey, b: MusicalKey): boolean {
  return a.tonic === b.tonic && a.mode === b.mode;
}

// Display only: nothing that compares or shifts keys may use the spelled name.
export function spelledTonic(key: MusicalKey): string {
  const spellings: Record<string, string> = KEY_SPELLING[key.mode];

  return spellings[key.tonic] ?? key.tonic;
}

export function formatKey(key: MusicalKey): string {
  return `${spelledTonic(key)} ${key.mode}`;
}

export function shiftKey(key: MusicalKey, semitones: number): MusicalKey {
  const tonic =
    PITCH_CLASSES[wrap(semitoneOf(key.tonic) + semitones, MUSIC_INTERVAL.octave)] ?? key.tonic;

  return { tonic, mode: key.mode };
}

// Same notes, other mode: A minor ↔ C major.
export function relativeOf(key: MusicalKey): MusicalKey {
  const isMinor = key.mode === KEY_MODE.minor;
  const shifted = shiftKey(
    key,
    isMinor ? MUSIC_INTERVAL.relativeMajor : -MUSIC_INTERVAL.relativeMajor,
  );

  return { tonic: shifted.tonic, mode: isMinor ? KEY_MODE.major : KEY_MODE.minor };
}

function camelotParts(key: MusicalKey): { number: number; letter: string } {
  const isMinor = key.mode === KEY_MODE.minor;
  const majorTonic = isMinor ? relativeOf(key).tonic : key.tonic;
  const stepsFromC = wrap(semitoneOf(majorTonic) * MUSIC_INTERVAL.fifth, MUSIC_INTERVAL.octave);
  const number = wrap(CAMELOT.numberOfC - 1 + stepsFromC, CAMELOT.wheelSize) + 1;
  const letter = isMinor ? CAMELOT.minorLetter : CAMELOT.majorLetter;

  return { number, letter };
}

export function camelotOf(key: MusicalKey): string {
  const { number, letter } = camelotParts(key);

  return `${number}${letter}`;
}

// Same code, one step round the wheel (12 wraps to 1), or same number other letter.
export function camelotCompatible(a: MusicalKey, b: MusicalKey): boolean {
  const first = camelotParts(a);
  const second = camelotParts(b);
  const steps = wrap(first.number - second.number, CAMELOT.wheelSize);
  const neighbours =
    first.letter === second.letter && (steps === 1 || steps === CAMELOT.wheelSize - 1);

  return steps === 0 || neighbours;
}
