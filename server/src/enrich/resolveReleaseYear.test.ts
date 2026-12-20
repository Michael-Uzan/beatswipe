import { describe, expect, it } from 'vitest';

import { resolveReleaseYear, yearOf } from './resolveReleaseYear';

describe('resolveReleaseYear', () => {
  it('musicbrainz year wins over a compilation year', () => {
    expect(resolveReleaseYear({ musicbrainz: 2002, deezer: 2013, youtube: null })).toEqual({
      year: 2002,
      trusted: true,
    });
  });

  it('a later reissue year does not untrust', () => {
    expect(resolveReleaseYear({ musicbrainz: 1994, deezer: 2011, youtube: 2011 }).trusted).toBe(
      true,
    );
  });

  it('an earlier year elsewhere untrusts', () => {
    expect(resolveReleaseYear({ musicbrainz: 2005, deezer: 1999, youtube: null })).toEqual({
      year: 2005,
      trusted: false,
    });
  });

  it('one year apart is fine', () => {
    expect(resolveReleaseYear({ musicbrainz: 2001, deezer: 2000, youtube: null }).trusted).toBe(
      true,
    );
  });

  it('falls back to youtube when nothing else has a year', () => {
    expect(resolveReleaseYear({ musicbrainz: null, deezer: null, youtube: 2019 })).toEqual({
      year: 2019,
      trusted: true,
    });
  });

  it('no year at all', () => {
    expect(resolveReleaseYear({ musicbrainz: null, deezer: null, youtube: null })).toEqual({
      year: null,
      trusted: false,
    });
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
