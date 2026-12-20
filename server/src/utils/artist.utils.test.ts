import { describe, expect, it } from 'vitest';

import { splitArtistCredit } from './artist.utils';

describe('splitArtistCredit', () => {
  it('keeps the full credit and splits on & and feat.', () => {
    expect(splitArtistCredit('Calvin Harris & Dua Lipa feat. X')).toEqual([
      'Calvin Harris & Dua Lipa feat. X',
      'calvin harris',
      'dua lipa',
      'x',
    ]);
  });
});
