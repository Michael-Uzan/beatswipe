import { describe, expect, it } from 'vitest';

import { createRng } from './random.utils';

function sequence(seed: string): number[] {
  const rng = createRng(seed);

  return Array.from({ length: 5 }, () => rng.next());
}

describe('createRng', () => {
  it('the same seed gives the same sequence', () => {
    expect(sequence('quiz-1')).toEqual(sequence('quiz-1'));
    expect(sequence('quiz-1')).not.toEqual(sequence('quiz-2'));
  });

  it('next stays in [0, 1) and int stays below its bound', () => {
    const rng = createRng('bounds');
    const values = Array.from({ length: 500 }, () => rng.next());
    const ints = Array.from({ length: 500 }, () => rng.int(4));

    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
    expect(new Set(ints)).toEqual(new Set([0, 1, 2, 3]));
  });

  it('shuffle keeps every item and leaves the input alone', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    const shuffled = createRng('shuffle').shuffle(items);

    expect([...shuffled].sort()).toEqual(items);
    expect(items).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('pick refuses an empty list instead of returning undefined', () => {
    expect(() => createRng('empty').pick([])).toThrow();
  });
});
