import { describe, expect, it } from 'vitest';

import { formatDuration } from './duration.utils';

describe('formatDuration', () => {
  it('pads seconds so 4:05 never shows as 4:5', () => {
    expect(formatDuration(245)).toBe('4:05');
    expect(formatDuration(59)).toBe('0:59');
    expect(formatDuration(482)).toBe('8:02');
  });
});
