import { describe, expect, it } from 'vitest';

import { isReissueTagged } from './reissue';

describe('isReissueTagged', () => {
  it('a bracketed version tag marks a reissue', () => {
    expect(isReissueTagged('My Immortal (Band Version)', 'Fallen')).toBe(true);
    expect(isReissueTagged('Bring Me to Life (Synthesis)', 'Synthesis')).toBe(true);
    expect(isReissueTagged('Zombie', 'No Need to Argue (Deluxe Edition)')).toBe(true);
    expect(isReissueTagged('Song - 2011 Remaster', 'X')).toBe(true);
    expect(isReissueTagged('Song [Live]', 'X')).toBe(true);
  });

  it('a tag word inside the real title is not a reissue', () => {
    expect(isReissueTagged('Live Your Life', 'Paper Trail')).toBe(false);
    expect(isReissueTagged('Love Version 2', 'Album')).toBe(false);
    expect(isReissueTagged('Edit Me', 'Mono Dreams')).toBe(false);
  });

  it('brackets without a tag word are not a reissue', () => {
    expect(isReissueTagged('Hurt (feat. Someone)', 'Fearless (Taylor)')).toBe(false);
  });
});
