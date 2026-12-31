import { describe, expect, it } from 'vitest';

import { currentCapitals } from './capitals.utils';

function row(country: string, city: string, rank = 'NormalRank') {
  const countryLabel = country;

  return { country, countryLabel, city, label: city, rank, lat: 1, lon: 2 };
}

function ids(rows: ReturnType<typeof row>[], skip: string[] = []) {
  return currentCapitals(rows, skip).map((capital) => capital.qid);
}

describe('currentCapitals', () => {
  it('lets a preferred capital replace the other ones of its country', () => {
    expect(ids([row('de', 'bonn'), row('de', 'berlin', 'PreferredRank')])).toEqual(['berlin']);
  });

  it('keeps both capitals when the data prefers neither', () => {
    expect(ids([row('bo', 'sucre'), row('bo', 'lapaz')])).toEqual(['sucre', 'lapaz']);
  });

  it('lists a city once and leaves out the excluded ones', () => {
    const rows = [row('gb', 'london'), row('gbr', 'london'), row('tr', 'ankara')];

    expect(ids(rows, ['ankara'])).toEqual(['london']);
  });

  it('uses the short everyday name of a country', () => {
    const rows = [row('Kingdom of Denmark', 'copenhagen'), row('France', 'paris')];
    const countries = currentCapitals(rows, []).map((capital) => capital.country);

    expect(countries).toEqual(['Denmark', 'France']);
  });
});
