import { rawLyricsKey } from '../cache/cacheKeys';
import { CACHE_TTL_SEC } from '../config/cache.config';
import type { KeyValueStore } from '../types/cache.types';
import type { LyricsCache } from '../types/enrich.types';

// Raw lyrics live only here, for an hour (data-privacy rule). A Redis failure just means
// later tools refetch them from LRCLIB by id.
export function rawLyricsCache(store: KeyValueStore): LyricsCache {
  return {
    save: async (isrc, lyrics) => {
      await store.set(rawLyricsKey(isrc), lyrics, CACHE_TTL_SEC.rawLyrics).catch(() => undefined);
    },
    load: (isrc) => store.get(rawLyricsKey(isrc)).catch(() => null),
  };
}
