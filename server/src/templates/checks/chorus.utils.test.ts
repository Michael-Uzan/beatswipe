import { describe, expect, it } from 'vitest';

import { blankLines, candidateWords, chorusWords } from './chorus.utils';

describe('chorus word helpers', () => {
  it("don't and love, compare as words", () => {
    expect(chorusWords(["Don't stop, love,", 'LOVE me'])).toEqual([
      'dont',
      'stop',
      'love',
      'love',
      'me',
    ]);
  });

  it('a blank word that appears twice is blanked twice', () => {
    expect(blankLines(['Love, love, my love', 'Lovely day'], 'love')).toBe(
      '___, ___, my ___ / Lovely day',
    );
  });

  it('blanks a word inside a hyphenated or slashed token', () => {
    expect(blankLines(['Love-sick and blue'], 'sick')).toBe('Love-___ and blue');
    expect(blankLines(['Love-sick and blue'], 'love')).toBe('___-sick and blue');
    expect(blankLines(['love/hate'], 'hate')).toBe('love/___');
  });

  it('blanks every occurrence, hyphenated or not', () => {
    expect(blankLines(['love, my love-sick heart'], 'love')).toBe('___, my ___-sick heart');
  });

  it("an apostrophe word blanks as one word: Don't → dont", () => {
    expect(blankLines(["Don't stop"], 'dont')).toBe('___ stop');
  });

  it('candidate blanks skip stop words and short words', () => {
    expect(candidateWords(['Baby, just hold the lantern', 'with me tonight'])).toEqual([
      'hold',
      'lantern',
      'tonight',
    ]);
  });
});
