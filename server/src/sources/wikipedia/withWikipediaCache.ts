import { wikiSearchKey } from '../../cache/cacheKeys';
import { readThrough } from '../../cache/readThrough';
import { CACHE_TTL_SEC } from '../../config/cache.config';
import type { KeyValueStore } from '../../types/cache.types';
import type { WikipediaClient } from '../../types/wikipedia.types';
import { wikiPagesSchema } from './wikipedia.schemas';

// Empty results cached as long as hits: Wikipedia changes slowly.
export function withWikipediaCache(client: WikipediaClient, store: KeyValueStore): WikipediaClient {
  return {
    search: (query) =>
      readThrough({
        store,
        key: wikiSearchKey(query),
        schema: wikiPagesSchema,
        ttlSec: () => CACHE_TTL_SEC.wikiSearch,
        load: () => client.search(query),
      }),
  };
}
