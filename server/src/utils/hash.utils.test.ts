import { describe, expect, it } from 'vitest';

import { hashKey } from './hash.utils';

describe('hashKey', () => {
  it('same input gives the same key', () => {
    expect(hashKey('Johnny Cash Hurt')).toBe(hashKey('Johnny Cash Hurt'));
  });

  it('different input gives a different key', () => {
    expect(hashKey('Johnny Cash Hurt')).not.toBe(hashKey('Johnny Cash Hurt '));
  });

  it('is 32 hex characters long', () => {
    expect(hashKey('x')).toMatch(/^[0-9a-f]{32}$/);
  });
});
