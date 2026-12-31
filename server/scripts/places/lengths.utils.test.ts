import { describe, expect, it } from 'vitest';

import { chooseClaim, lengthFlags, toClaims, toMetres } from './lengths.utils';

function claim(amount: string, unit: string, rank = 'normal') {
  const value = { amount, unit: `http://www.wikidata.org/entity/${unit}` };

  return { rank, mainsnak: { datavalue: { value } } };
}

describe('toMetres', () => {
  it('does not read feet or miles as metres', () => {
    expect(toMetres(8981, 'foot')).toBe(2737.41);
    expect(toMetres(277, 'mile')).toBe(445788.29);
    expect(toMetres(1.9, 'kilometre')).toBe(1900);
  });
});

describe('lengthFlags', () => {
  it('flags two lengths more than 5% apart and lists both', () => {
    expect(lengthFlags([330, 300])).toEqual([
      'Lengths found differ by more than 5%: 300 m, 330 m.',
    ]);
  });

  it('stays quiet about rounding differences', () => {
    expect(lengthFlags([1000, 1050])).toEqual([]);
    expect(lengthFlags([400])).toEqual([]);
  });
});

describe('Wikidata claims', () => {
  it('converts every unit and ignores withdrawn values', () => {
    const claims = [claim('+1.9', 'Q828224'), claim('+900', 'Q11573', 'deprecated')];

    expect(toClaims(claims)).toEqual([{ metres: 1900, preferred: false }]);
  });

  it('takes the preferred value over the first one', () => {
    const claims = [claim('+324', 'Q11573'), claim('+330', 'Q11573', 'preferred')];

    expect(chooseClaim(toClaims(claims))).toBe(330);
    expect(chooseClaim(toClaims(claims.slice(0, 1)))).toBe(324);
  });

  it('fails loudly on a unit it cannot convert', () => {
    expect(() => toClaims([claim('+3', 'Q218593')])).toThrow(/Q218593/);
  });

  it('has nothing to choose without claims', () => {
    expect(chooseClaim(toClaims([]))).toBeNull();
  });
});
