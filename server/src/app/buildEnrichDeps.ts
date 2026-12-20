import type { EnrichSource } from '@beatswipe/shared';

import { GETSONGBPM } from '../config/getsongbpm.config';
import { LRCLIB } from '../config/lrclib.config';
import { MUSICBRAINZ } from '../config/musicbrainz.config';
import { WIKIPEDIA } from '../config/wikipedia.config';
import { rawLyricsCache } from '../enrich/rawLyricsCache';
import { createGetsongbpmClient } from '../sources/getsongbpm/createGetsongbpmClient';
import { createThrottle } from '../sources/http/createThrottle';
import { createLrclibClient } from '../sources/lrclib/createLrclibClient';
import { createMusicbrainzClient } from '../sources/musicbrainz/createMusicbrainzClient';
import { createWikipediaClient } from '../sources/wikipedia/createWikipediaClient';
import { withWikipediaCache } from '../sources/wikipedia/withWikipediaCache';
import type { KeyValueStore } from '../types/cache.types';
import type { DeezerClient } from '../types/deezer.types';
import type { EnrichDeps } from '../types/enrich.types';
import type { HttpDeps, Throttle } from '../types/http.types';
import type { PlaylistStore, TrackStore } from '../types/store.types';
import { sleep } from '../utils/async.utils';
import { describeError } from '../utils/errors.utils';

interface EnrichWiring {
  http: HttpDeps;
  tracks: TrackStore;
  playlists: PlaylistStore;
  store: KeyValueStore;
  deezer: DeezerClient;
  getsongbpmApiKey: string | null;
}

function throttleOf(minIntervalMs: number): Throttle {
  return createThrottle({ minIntervalMs, now: () => Date.now(), sleep });
}

function logSourceError(source: EnrichSource, error: unknown): void {
  console.warn(`enrich ${source} failed: ${describeError(error)}`);
}

// One throttle per source: each API has its own rate limit.
export function buildEnrichDeps(wiring: EnrichWiring): EnrichDeps {
  const { http, store } = wiring;
  const tempo = wiring.getsongbpmApiKey
    ? createGetsongbpmClient({
        apiKey: wiring.getsongbpmApiKey,
        http,
        throttle: throttleOf(GETSONGBPM.minIntervalMs),
      })
    : null;
  const wikipedia = createWikipediaClient({ http, throttle: throttleOf(WIKIPEDIA.minIntervalMs) });

  return {
    musicbrainz: createMusicbrainzClient({ http, throttle: throttleOf(MUSICBRAINZ.minIntervalMs) }),
    deezer: wiring.deezer,
    tempo,
    wikipedia: withWikipediaCache(wikipedia, store),
    lrclib: createLrclibClient({ http, throttle: throttleOf(LRCLIB.minIntervalMs) }),
    lyricsCache: rawLyricsCache(store),
    tracks: wiring.tracks,
    playlists: wiring.playlists,
    now: () => new Date(),
    onSourceError: logSourceError,
  };
}
