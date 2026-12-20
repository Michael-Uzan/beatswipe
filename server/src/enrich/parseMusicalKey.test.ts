import { describe, expect, it } from 'vitest';

import { parseMusicalKey } from './parseMusicalKey';

describe('parseMusicalKey', () => {
  it.each([
    ['C', 'C', 'major'],
    ['Em', 'E', 'minor'],
    ['F#m', 'F#', 'minor'],
    ['F♯m', 'F#', 'minor'],
    ['Bb', 'A#', 'major'],
    ['B♭m', 'A#', 'minor'],
    ['A minor', 'A', 'minor'],
    ['Db major', 'C#', 'major'],
    ['Cb', 'B', 'major'],
  ])('reads %s as %s %s', (raw, tonic, mode) => {
    expect(parseMusicalKey(raw)).toEqual({ tonic, mode });
  });

  it('unparseable is null', () => {
    expect(parseMusicalKey('H#x')).toBeNull();
    expect(parseMusicalKey('')).toBeNull();
    expect(parseMusicalKey(null)).toBeNull();
  });
});
