import { describe, expect, it } from 'vitest';

import { parseIsoDuration } from './isoDuration.utils';

describe('parseIsoDuration', () => {
  it('reads minutes and seconds', () => {
    expect(parseIsoDuration('PT3M45S')).toBe(225);
  });

  it('reads hours for long mixes', () => {
    expect(parseIsoDuration('PT1H2M3S')).toBe(3723);
  });

  it('reads seconds only', () => {
    expect(parseIsoDuration('PT45S')).toBe(45);
  });

  it('treats a live stream (P0D) as zero', () => {
    expect(parseIsoDuration('P0D')).toBe(0);
  });

  it('returns zero for garbage instead of NaN', () => {
    expect(parseIsoDuration('three minutes')).toBe(0);
  });
});
