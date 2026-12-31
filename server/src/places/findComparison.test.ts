import { describe, expect, it } from 'vitest';

import { TRAVEL_MODE } from '../consts/place.consts';
import type { Comparison } from '../types/place.types';
import { createRng } from '../utils/random.utils';
import { findComparison } from './findComparison';

const SEEDS = Array.from({ length: 50 }, (_, i) => `s${i}`);

function made(key: string, seconds: number): Comparison {
  return {
    key,
    mode: TRAVEL_MODE.walk,
    metres: seconds,
    seconds,
    placeIds: [key],
    text: key,
    sourceUrl: 'https://example.org',
  };
}

function keysFound(seconds: number, comparisons: Comparison[]): Set<string | undefined> {
  return new Set(
    SEEDS.map(
      (seed) => findComparison(seconds, TRAVEL_MODE.walk, comparisons, createRng(seed))?.key,
    ),
  );
}

describe('findComparison', () => {
  it('never returns a trip more than 3% off the music', () => {
    const comparisons = [
      made('tooShort', 969.9),
      made('lowEdge', 970),
      made('highEdge', 1030),
      made('tooLong', 1030.1),
    ];

    expect(keysFound(1000, comparisons)).toEqual(new Set(['lowEdge', 'highEdge']));
  });

  it('compares unrounded times: a match that only rounding would give is not one', () => {
    // 4:14.5 against a 4:22.2 trip would both read "about 4 minutes".
    expect(keysFound(254.5, [made('near', 262.2)])).toEqual(new Set([undefined]));
  });

  it('ignores trips of another mode', () => {
    const comparisons = [made('walk', 1000)];

    expect(findComparison(1000, TRAVEL_MODE.run, comparisons, createRng('a'))).toBeNull();
  });

  it('returns null rather than a bad match or a nonsense length', () => {
    const comparisons = [made('place', 1000)];

    for (const seconds of [5000, 0, -1000, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(findComparison(seconds, TRAVEL_MODE.walk, comparisons, createRng('a'))).toBeNull();
    }
  });
});
