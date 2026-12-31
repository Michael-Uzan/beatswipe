import { describe, expect, it } from 'vitest';

import { LANDMARK_GROUP } from '../../src/consts/place.consts';
import { toCity, slugId } from './cities.utils';
import { toLandmark } from './landmarks.utils';
import type { LandmarkSeed } from './places.types';

const SEED: LandmarkSeed = {
  id: 'mile',
  group: LANDMARK_GROUP.streets,
  name: 'the Mile',
  wikidata: { qid: 'Q1', label: 'Mile', property: 'P2043' },
};
const PAGE = 'https://en.wikipedia.org/wiki/Mile';

describe('toLandmark', () => {
  it('links the page that states the length used and flags that it is not Wikidata', () => {
    const typed = { amount: 1.609, unit: 'kilometre' as const, url: PAGE };
    const row = toLandmark({ ...SEED, typed }, [{ metres: 2758, preferred: false }]);

    expect(row.metres).toBe(1609);
    expect(row.sources).toEqual([PAGE, 'https://www.wikidata.org/wiki/Q1']);
    expect(row.review).toEqual({
      lengthsFound: [1609, 2758],
      flags: [
        'Lengths found differ by more than 5%: 1609 m, 2758 m.',
        'Length is from en.wikipedia.org, not Wikidata.',
      ],
    });
  });

  it('does not cite a Wikidata page that has no length', () => {
    const typed = { amount: 500, unit: 'metre' as const, url: PAGE };
    const row = toLandmark({ ...SEED, typed }, []);

    expect(row.sources).toEqual([PAGE]);
    expect(row.review?.flags).toEqual(['Length is from en.wikipedia.org, Wikidata has none.']);
  });

  it('flags a place nobody walks from end to end, the same way on every fetch', () => {
    const typed = { amount: 500, unit: 'metre' as const, url: PAGE };
    const row = toLandmark({ ...SEED, typed, notWalkable: true }, []);

    expect(row.status).toBe('draft');
    expect(row.review?.flags).toContain('not walkable end to end');
  });

  it('refuses to make up a length', () => {
    expect(() => toLandmark(SEED, [])).toThrow(/mile/);
  });
});

describe('city rows', () => {
  it('makes plain ids from accented or punctuated names', () => {
    expect(['São Paulo', 'Washington, D.C.', 'Chișinău'].map(slugId)).toEqual([
      'saoPaulo',
      'washingtonDC',
      'chisinau',
    ]);
  });

  it('uses the short name and marks a famous city', () => {
    const found = {
      qid: 'Q60',
      label: 'New York City',
      lat: 40.712777,
      lon: -74.006111,
      country: 'USA',
    };
    const city = toCity(found, 'usa');

    expect([city.id, city.name, city.famous]).toEqual(['newYork', 'New York', true]);
    expect(city.country).toBe('USA');
    expect([city.lat, city.lon, city.status]).toEqual([40.7128, -74.0061, 'draft']);
  });
});
