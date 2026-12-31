import { describe, expect, it } from 'vitest';

import { PARIS } from '../../src/places/places.fixtures';
import type { City } from '../../src/types/place.types';
import { keepApproval } from './merge.utils';

const DRAFT: City = { ...PARIS, status: 'draft' };

function merged(fresh: City[], previous: City[]) {
  return keepApproval(fresh, previous, (city) => city.id).map((city) => city.status);
}

describe('keepApproval', () => {
  it('does not wipe the review of a row whose data did not change', () => {
    const reordered = Object.fromEntries(Object.entries(PARIS).reverse()) as City;

    expect(merged([DRAFT], [reordered])).toEqual(['approved']);
  });

  it('asks for a new review when anything about a row changed', () => {
    expect(merged([{ ...DRAFT, lat: 48.9 }], [PARIS])).toEqual(['draft']);
    expect(merged([{ ...DRAFT, name: 'Parigi' }], [PARIS])).toEqual(['draft']);
  });

  it('writes a new row as draft', () => {
    expect(merged([DRAFT], [])).toEqual(['draft']);
  });
});
