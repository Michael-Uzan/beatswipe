import { describe, expect, it } from 'vitest';

import { FakeKeyValueStore } from '../../cache/FakeKeyValueStore';
import { wikiSearchKey } from '../../cache/cacheKeys';
import { FakeWikipediaClient } from './FakeWikipediaClient';
import { withWikipediaCache } from './withWikipediaCache';

const page = {
  index: 1,
  title: 'Yellow (Coldplay song)',
  url: 'u',
  extract: 'e',
  isDisambiguation: false,
};

describe('withWikipediaCache', () => {
  it('second identical search makes no call', async () => {
    const fake = new FakeWikipediaClient({ q: [page] });
    const client = withWikipediaCache(fake, new FakeKeyValueStore());
    await client.search('q');

    await expect(client.search('q')).resolves.toEqual([page]);
    expect(fake.queries).toEqual(['q']);
  });

  it('caches empty results for 30 days too', async () => {
    const store = new FakeKeyValueStore();
    await withWikipediaCache(new FakeWikipediaClient(), store).search('nothing');

    expect(store.ttls.get(wikiSearchKey('nothing'))).toBe(2_592_000);
  });
});
