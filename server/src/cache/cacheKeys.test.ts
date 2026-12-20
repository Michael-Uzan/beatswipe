import { describe, expect, it } from 'vitest';

import { deezerSearchKey, youtubePlaylistKey } from './cacheKeys';

describe('cacheKeys', () => {
  it('deezer key hides the raw query', () => {
    const key = deezerSearchKey('artist:"Johnny Cash" track:"Hurt"');

    expect(key).toMatch(/^deezer:search:[0-9a-f]{32}$/);
    expect(key).not.toContain('Cash');
  });

  it('youtube key carries the playlist id', () => {
    expect(youtubePlaylistKey('PL1')).toBe('yt:playlist:PL1');
  });
});
