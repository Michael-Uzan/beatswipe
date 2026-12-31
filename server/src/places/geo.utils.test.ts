import { describe, expect, it } from 'vitest';

import { straightMetres } from './geo.utils';
import { LONDON, PARIS } from './places.fixtures';

describe('straightMetres', () => {
  it('does not mix up degrees and radians on London to Paris', () => {
    const metres = straightMetres(LONDON, PARIS);

    expect(metres).toBeGreaterThan(340_000);
    expect(metres).toBeLessThan(348_000);
  });

  it('a city is no distance from itself', () => {
    expect(straightMetres(LONDON, LONDON)).toBe(0);
  });
});
