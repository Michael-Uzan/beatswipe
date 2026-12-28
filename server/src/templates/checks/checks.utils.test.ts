import { describe, expect, it } from 'vitest';

import { quotedTitle } from './checks.utils';

describe('quotedTitle', () => {
  it('quotes a plain title and drops tags', () => {
    expect(quotedTitle('Hurt (Remastered 2011)')).toBe('"Hurt"');
  });

  it('does not double the quotes of a quoted title', () => {
    expect(quotedTitle('"Heroes"')).toBe('"Heroes"');
  });
});
