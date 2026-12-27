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

  it('candidate blanks skip stop words and short words', () => {
    expect(candidateWords(['Baby, just hold the lantern', 'with me tonight'])).toEqual([
      'hold',
      'lantern',
      'tonight',
    ]);
  });
});
