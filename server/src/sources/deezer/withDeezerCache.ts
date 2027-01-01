import { deezerSearchKey } from '../../cache/cacheKeys';
import { readThrough } from '../../cache/readThrough';
import { CACHE_TTL_SEC } from '../../config/cache.config';
import type { KeyValueStore } from '../../types/cache.types';
import type { DeezerClient, DeezerTrack } from '../../types/deezer.types';
import { deezerTracksSchema } from './deezer.schemas';

function ttlFor(tracks: DeezerTrack[]): number {
  return tracks.length === 0 ? CACHE_TTL_SEC.deezerSearchEmpty : CACHE_TTL_SEC.deezerSearch;
}

export function withDeezerCache(client: DeezerClient, store: KeyValueStore): DeezerClient {
  return {
    search: (query) =>
      readThrough({
        store,
        key: deezerSearchKey(query),
        schema: deezerTracksSchema,
        ttlSec: ttlFor,
        load: () => client.search(query),
      }),
    // Not cached here: the date lands in the track document.
    getTrack: (deezerId) => client.getTrack(deezerId),
    // Never cached: the preview link expires.
    getMedia: (deezerId) => client.getMedia(deezerId),
  };
}
