import { describe, expect, it } from 'vitest';

import { FakeKeyValueStore } from '../cache/FakeKeyValueStore';
import { rawLyricsCache } from './rawLyricsCache';

describe('rawLyricsCache', () => {
  it('stores raw lyrics for one hour', async () => {
    const store = new FakeKeyValueStore();
    const cache = rawLyricsCache(store);
    await cache.save('ISRC1', 'la la');

    await expect(cache.load('ISRC1')).resolves.toBe('la la');
    expect(store.ttls.get('lyrics:raw:ISRC1')).toBe(3600);
  });

  it('a redis failure does not throw', async () => {
    const store = new FakeKeyValueStore();
    store.failing = true;
    const cache = rawLyricsCache(store);

    await expect(cache.save('ISRC1', 'la la')).resolves.toBeUndefined();
    await expect(cache.load('ISRC1')).resolves.toBeNull();
  });
});
