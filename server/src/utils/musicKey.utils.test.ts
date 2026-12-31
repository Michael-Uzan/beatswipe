import { describe, expect, it } from 'vitest';

import { KEY_MODE } from '../consts/enrich.consts';
import type { MusicalKey } from '../types/enrich.types';
import {
  camelotCompatible,
  camelotOf,
  formatKey,
  relativeOf,
  sameKey,
  semitoneOf,
  spelledTonic,
} from './musicKey.utils';

function minor(tonic: string): MusicalKey {
  return { tonic, mode: KEY_MODE.minor };
}

function major(tonic: string): MusicalKey {
  return { tonic, mode: KEY_MODE.major };
}

describe('musicKey utils', () => {
  it('A minor and C major are relatives', () => {
    expect(relativeOf(minor('A'))).toEqual(major('C'));
    expect(relativeOf(major('C'))).toEqual(minor('A'));
    expect(relativeOf(major('D#'))).toEqual(minor('C'));
  });

  it('maps keys to the standard Camelot wheel', () => {
    expect(camelotOf(major('C'))).toBe('8B');
    expect(camelotOf(minor('A'))).toBe('8A');
    expect(camelotOf(major('B'))).toBe('1B');
    expect(camelotOf(minor('G#'))).toBe('1A');
    expect(camelotOf(minor('C#'))).toBe('12A');
  });

  it('12A and 1A are compatible (wheel wraps)', () => {
    expect(camelotCompatible(minor('C#'), minor('G#'))).toBe(true);
  });

  it('only neighbours or the relative key mix smoothly', () => {
    expect(camelotCompatible(major('C'), major('G'))).toBe(true);
    expect(camelotCompatible(major('C'), minor('A'))).toBe(true);
    expect(camelotCompatible(major('C'), major('C'))).toBe(true);
    expect(camelotCompatible(major('C'), major('D'))).toBe(false);
    expect(camelotCompatible(major('C'), minor('E'))).toBe(false);
  });

  it('formats and compares keys', () => {
    expect(formatKey(minor('A'))).toBe('A minor');
    expect(semitoneOf('A#')).toBe(10);
    expect(sameKey(minor('A'), minor('A'))).toBe(true);
    expect(sameKey(minor('A'), major('A'))).toBe(false);
  });

  it('keys are spelled like musicians write them', () => {
    expect(formatKey(minor('A#'))).toBe('Bb minor');
    expect(formatKey(major('A#'))).toBe('Bb major');
    expect(formatKey(major('C#'))).toBe('Db major');
    expect(formatKey(minor('C#'))).toBe('C# minor');
    expect(formatKey(minor('D#'))).toBe('Eb minor');
    expect(formatKey(major('G#'))).toBe('Ab major');
    expect(formatKey(major('F#'))).toBe('F# major');
    expect(formatKey(minor('G#'))).toBe('G# minor');
  });

  it('a tonic on its own is spelled the same way, without the mode', () => {
    expect(spelledTonic(minor('A#'))).toBe('Bb');
    expect(spelledTonic(major('C#'))).toBe('Db');
    expect(spelledTonic(minor('C#'))).toBe('C#');
  });

  it('flat spelling leaves key maths alone', () => {
    expect(camelotOf(minor('A#'))).toBe('3A');
    expect(relativeOf(minor('A#'))).toEqual(major('C#'));
    expect(sameKey(minor('A#'), minor('A#'))).toBe(true);
  });
});
