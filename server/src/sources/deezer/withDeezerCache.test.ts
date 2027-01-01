import { describe, expect, it } from 'vitest';

import { FakeKeyValueStore } from '../../cache/FakeKeyValueStore';
import { deezerSearchKey } from '../../cache/cacheKeys';
import { FakeDeezerClient, fakeDeezerMedia, fakeDeezerTrack } from './FakeDeezerClient';
import { withDeezerCache } from './withDeezerCache';

describe('withDeezerCache', () => {
  it('second identical search makes no Deezer call', async () => {
    const fake = new FakeDeezerClient({ hurt: [fakeDeezerTrack()] });
    const client = withDeezerCache(fake, new FakeKeyValueStore());

    await client.search('hurt');
    const second = await client.search('hurt');

    expect(second).toEqual([fakeDeezerTrack()]);
    expect(fake.queries).toEqual(['hurt']);
  });

  it('caches an empty result for one day and a hit for 30 days', async () => {
    const store = new FakeKeyValueStore();
    const client = withDeezerCache(new FakeDeezerClient({ hurt: [fakeDeezerTrack()] }), store);

    await client.search('hurt');
    await client.search('missing');

    expect(store.ttls.get(deezerSearchKey('hurt'))).toBe(2_592_000);
    expect(store.ttls.get(deezerSearchKey('missing'))).toBe(86_400);
  });

  it('never serves an expired preview link from a cache', async () => {
    const media = fakeDeezerMedia();
    const fake = new FakeDeezerClient({}, {}, { 1: media });
    const client = withDeezerCache(fake, new FakeKeyValueStore());

    await client.getMedia(1);

    await expect(client.getMedia(1)).resolves.toEqual(media);
    expect(fake.mediaIds).toEqual([1, 1]);
  });

  it('does not cache a failure', async () => {
    const fake = new FakeDeezerClient({ hurt: new Error('deezer search failed') });
    const client = withDeezerCache(fake, new FakeKeyValueStore());

    await expect(client.search('hurt')).rejects.toThrow();
    await expect(client.search('hurt')).rejects.toThrow();
    expect(fake.queries).toHaveLength(2);
  });
});
