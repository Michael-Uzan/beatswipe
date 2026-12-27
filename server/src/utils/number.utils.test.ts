import { describe, expect, it } from 'vitest';

import { formatNumber } from './number.utils';

describe('formatNumber', () => {
  it('groups thousands with commas whatever the machine locale', () => {
    expect(formatNumber(1_500_000)).toBe('1,500,000');
    expect(formatNumber(42)).toBe('42');
  });
});
