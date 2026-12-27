import type { Db } from 'mongodb';

import { DEEZER } from '../config/deezer.config';
import { createMongoStores } from '../db/createMongoStores';
import { createDeezerClient } from '../sources/deezer/createDeezerClient';
import type { DeezerError } from '../sources/deezer/DeezerError';
import { withDeezerCache } from '../sources/deezer/withDeezerCache';
import { createThrottle } from '../sources/http/createThrottle';
import { createYoutubeClient } from '../sources/youtube/createYoutubeClient';
import { withYoutubeCache } from '../sources/youtube/withYoutubeCache';
import type { KeyValueStore } from '../types/cache.types';
import type { HttpDeps } from '../types/http.types';
import type { ImportDeps } from '../types/import.types';
import { sleep } from '../utils/async.utils';
import { describeError } from '../utils/errors.utils';

interface ImportWiring {
  http: HttpDeps;
  db: Db;
  store: KeyValueStore;
  youtubeApiKey: string;
}

function logLookupError(error: DeezerError): void {
  console.warn(`deezer lookup failed: ${describeError(error)}`);
}

export function buildImportDeps(wiring: ImportWiring): ImportDeps {
  const { http, db, store } = wiring;
  const stores = createMongoStores(db);
  const throttle = createThrottle({
    minIntervalMs: DEEZER.minIntervalMs,
    now: () => Date.now(),
    sleep,
  });
  const youtube = createYoutubeClient({ apiKey: wiring.youtubeApiKey, http });
  const deezer = createDeezerClient({ http, throttle });

  return {
    youtube: withYoutubeCache(youtube, store),
    deezer: withDeezerCache(deezer, store),
    playlists: stores.playlists,
    tracks: stores.tracks,
    now: () => new Date(),
    onLookupError: logLookupError,
  };
}
