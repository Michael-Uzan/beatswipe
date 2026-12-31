import { describe, expect, it } from 'vitest';

import { fingerprintOf } from './fingerprint';

describe('fingerprintOf', () => {
  it('fingerprint ignores track order and wording', () => {
    const first = { checkId: 'olderThan', trackIsrcs: ['B2', 'A1'], anchorId: null };
    const second = { checkId: 'olderThan', trackIsrcs: ['A1', 'B2'], anchorId: null };

    expect(fingerprintOf(first)).toBe('olderThan|A1,B2|-');
    expect(fingerprintOf(second)).toBe(fingerprintOf(first));
  });

  it('a different anchor makes a different card', () => {
    const base = { checkId: 'anchorDuration', trackIsrcs: ['A1'] };

    expect(fingerprintOf({ ...base, anchorId: 'bolt-100m' })).not.toBe(
      fingerprintOf({ ...base, anchorId: 'stairway' }),
    );
  });

  it('two missing words shared by the same songs are two cards, not one repeat', () => {
    const base = { checkId: 'sharedBlank', trackIsrcs: ['A1', 'B2'], anchorId: null };

    expect(fingerprintOf({ ...base, subject: 'lantern' })).not.toBe(
      fingerprintOf({ ...base, subject: 'harbour' }),
    );
  });
});
