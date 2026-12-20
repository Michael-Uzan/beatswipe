import { youtubePlaylistKey } from '../../cache/cacheKeys';
import { readThrough } from '../../cache/readThrough';
import { CACHE_TTL_SEC } from '../../config/cache.config';
import type { KeyValueStore } from '../../types/cache.types';
import type { YoutubeClient } from '../../types/youtube.types';
import { playlistVideosSchema } from './youtube.schemas';

export function withYoutubeCache(client: YoutubeClient, store: KeyValueStore): YoutubeClient {
  return {
    getPlaylistVideos: (playlistId) =>
      readThrough({
        store,
        key: youtubePlaylistKey(playlistId),
        schema: playlistVideosSchema,
        ttlSec: () => CACHE_TTL_SEC.youtubePlaylist,
        load: () => client.getPlaylistVideos(playlistId),
      }),
  };
}
