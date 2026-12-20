import { describe, expect, it } from 'vitest';

import { similarity } from './similarity.utils';

describe('similarity', () => {
  it('identical after normalizing is 1', () => {
    expect(similarity('AC/DC', 'ac dc')).toBe(1);
  });

  it('unrelated is low', () => {
    expect(similarity('Johnny Cash', 'Billie Eilish')).toBeLessThan(0.3);
  });

  it('empty is 0', () => {
    expect(similarity('', 'Hurt')).toBe(0);
    expect(similarity('!!!', 'Hurt')).toBe(0);
  });

  it('is rounded to 3 places', () => {
    const value = similarity('Huntrix', 'HUNTR/X');

    expect(value).toBe(Number(value.toFixed(3)));
    expect(value).toBeGreaterThan(0.6);
  });
});
