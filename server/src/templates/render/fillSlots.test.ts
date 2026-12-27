import { describe, expect, it } from 'vitest';

import { fillSlots } from './fillSlots';

describe('fillSlots', () => {
  it('fills every slot, dotted names included', () => {
    const text = fillSlots('{track} came out in {A.year}.', { track: 'Track 1', 'A.year': '1994' });

    expect(text).toBe('Track 1 came out in 1994.');
  });

  it('an unfilled slot throws with its name', () => {
    expect(() => fillSlots('{track} is {mode}.', { track: 'Track 1' })).toThrow(
      'unfilled slot {mode}',
    );
  });

  it('does not re-read braces that come from slot values', () => {
    expect(fillSlots('"{chorus}"', { chorus: 'a {weird} line' })).toBe('"a {weird} line"');
  });
});
