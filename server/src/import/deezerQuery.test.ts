import { describe, expect, it } from 'vitest';

import { looseQuery, strictQuery } from './deezerQuery';

describe('deezerQuery', () => {
  it('strict query drops quotes from the title', () => {
    const wanted = { artist: 'David  Bowie', title: '"Heroes"', durationSec: 0 };

    expect(strictQuery(wanted)).toBe('artist:"David Bowie" track:"Heroes"');
  });

  it('loose query is artist then title', () => {
    expect(looseQuery({ artist: 'Johnny Cash', title: 'Hurt', durationSec: 0 })).toBe(
      'Johnny Cash Hurt',
    );
  });
});
