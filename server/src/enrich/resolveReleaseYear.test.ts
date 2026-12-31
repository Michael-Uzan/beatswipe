import { describe, expect, it } from 'vitest';

import { resolveReleaseYear, yearOf } from './resolveReleaseYear';

describe('resolveReleaseYear', () => {
  it('musicbrainz year wins over a compilation year', () => {
    expect(
      resolveReleaseYear({ musicbrainz: '2002-05-01', deezer: 2013, youtube: null, article: null }),
    ).toEqual({
      year: 2002,
      trusted: true,
    });
  });

  it('a later reissue year does not untrust', () => {
    expect(
      resolveReleaseYear({ musicbrainz: '1994-05-01', deezer: 2011, youtube: 2011, article: null })
        .trusted,
    ).toBe(true);
  });

  it('an earlier year elsewhere untrusts', () => {
    expect(
      resolveReleaseYear({ musicbrainz: '2005-05-01', deezer: 1999, youtube: null, article: null }),
    ).toEqual({
      year: 2005,
      trusted: false,
    });
  });

  it('one year apart is fine', () => {
    expect(
      resolveReleaseYear({ musicbrainz: '2001-05-01', deezer: 2000, youtube: null, article: null })
        .trusted,
    ).toBe(true);
  });

  it('falls back to youtube when nothing else has a year', () => {
    expect(
      resolveReleaseYear({ musicbrainz: null, deezer: null, youtube: 2019, article: null }),
    ).toEqual({
      year: 2019,
      trusted: true,
    });
  });

  it('no year at all', () => {
    expect(
      resolveReleaseYear({ musicbrainz: null, deezer: null, youtube: null, article: null }),
    ).toEqual({
      year: null,
      trusted: false,
    });
  });
});

describe('resolveReleaseYear with a Wikipedia article', () => {
  const released = (date: string) => `A song released on ${date} by Epic Records.`;

  it('the article replaces a year-only musicbrainz date', () => {
    const article = released('November 24, 1997');

    expect(
      resolveReleaseYear({ musicbrainz: '1996', deezer: 2008, youtube: null, article }),
    ).toEqual({ year: 1997, trusted: true });
  });

  it('the article plus deezer replace a full musicbrainz date', () => {
    const article = released('23 October 2025');

    expect(
      resolveReleaseYear({ musicbrainz: '2026-09-25', deezer: 2025, youtube: null, article }),
    ).toEqual({ year: 2025, trusted: true });
  });

  it('a full date that only the article disputes is not trusted', () => {
    const article = released('3 May 2001');

    expect(
      resolveReleaseYear({ musicbrainz: '1998-04-02', deezer: 2010, youtube: null, article }),
    ).toEqual({ year: 1998, trusted: false });
  });

  it('deezer backing musicbrainz means another recording of the song', () => {
    const article = released('January 13, 2003');

    expect(
      resolveReleaseYear({ musicbrainz: '2017-08-18', deezer: 2017, youtube: null, article }),
    ).toEqual({ year: 2017, trusted: true });
  });

  it('an earlier year from both the article and deezer wins even if the later one is mentioned', () => {
    const article = `${released('23 April 2024')} It was re-released in 2025.`;

    expect(
      resolveReleaseYear({ musicbrainz: '2025-02-18', deezer: 2024, youtube: null, article }),
    ).toEqual({ year: 2024, trusted: true });
  });

  it('a decade is not a mention of the year', () => {
    const article = `${released('July 17, 2001')} The most played song of the 2000s.`;

    expect(
      resolveReleaseYear({ musicbrainz: '2000', deezer: 2013, youtube: null, article }),
    ).toEqual({ year: 2001, trusted: true });
  });

  it('keeps the musicbrainz year when the article mentions it too', () => {
    const article = `${released('9 March 2007')} It was covered by Kato in 2010.`;

    expect(
      resolveReleaseYear({ musicbrainz: '2010', deezer: 2010, youtube: null, article }),
    ).toEqual({ year: 2010, trusted: true });
  });
});

describe('yearOf', () => {
  it('reads the year from a full or partial date', () => {
    expect(yearOf('2001-02-26')).toBe(2001);
    expect(yearOf('1969')).toBe(1969);
  });

  it('rejects empty, zero and pre-1900 dates', () => {
    expect(yearOf(null)).toBeNull();
    expect(yearOf('0000-00-00')).toBeNull();
    expect(yearOf('1066-10-14')).toBeNull();
  });
});
