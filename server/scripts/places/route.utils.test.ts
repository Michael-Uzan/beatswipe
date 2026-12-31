import { describe, expect, it } from 'vitest';

import { cityRow, BOSTON, PROVIDENCE, LONDON, PARIS } from '../../src/places/places.fixtures';
import { BOSTON_PROVIDENCE, HELSINKI_TALLINN, NO_ROUTE } from './places.fixtures';
import { candidatePairs, detourFlags, routeOutcome } from './route.utils';

describe('routeOutcome', () => {
  it('drops a route that takes a ferry', () => {
    expect(routeOutcome(HELSINKI_TALLINN)).toEqual({ dropped: 'ferry or train' });
  });

  it('keeps the length of an all-road route', () => {
    expect(routeOutcome(BOSTON_PROVIDENCE)).toEqual({ metres: 81119 });
  });

  it('drops a pair with no route at all', () => {
    expect(routeOutcome(NO_ROUTE)).toEqual({ dropped: 'no route' });
  });

  it('refuses a reply it does not understand instead of dropping the pair for good', () => {
    expect(() => routeOutcome({ code: 'TooBig' })).toThrow(/TooBig/);
    expect(() => routeOutcome(null)).toThrow();
  });
});

describe('detourFlags', () => {
  it('flags a road over 1.6 times the straight line', () => {
    expect(detourFlags(161_000, 100_000)).toEqual([
      'Road is 1.6 times the straight line (161 km against 100 km).',
    ]);
    expect(detourFlags(160_000, 100_000)).toEqual([]);
  });
});

describe('candidatePairs', () => {
  it('pairs only cities of one region that are 40 to 600 km apart, once each', () => {
    const tooNear = cityRow('near', 'Near', { lat: 51.6, lon: -0.1278 });
    const pairs = candidatePairs([LONDON, PARIS, tooNear, BOSTON, PROVIDENCE]);

    expect(pairs.map(([from, to]) => `${from.id}-${to.id}`)).toEqual([
      'london-paris',
      'paris-near',
      'boston-providence',
    ]);
  });
});
