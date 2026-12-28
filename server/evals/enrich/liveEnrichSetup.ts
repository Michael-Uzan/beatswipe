import { buildEnrichDeps } from '../../src/app/buildEnrichDeps';
import { FakeKeyValueStore } from '../../src/cache/FakeKeyValueStore';
import { DEEZER } from '../../src/config/deezer.config';
import { loadEnv } from '../../src/config/loadEnv';
import { FakePlaylistStore } from '../../src/db/FakePlaylistStore';
import { FakeTrackStore } from '../../src/db/FakeTrackStore';
import { createDeezerClient } from '../../src/sources/deezer/createDeezerClient';
import { createThrottle } from '../../src/sources/http/createThrottle';
import { sleep } from '../../src/utils/async.utils';
import type { DeezerClient } from '../../src/types/deezer.types';
import type { EnrichDeps } from '../../src/types/enrich.types';
import { IMPORT_EVAL } from '../import/importEval.config';
import { replayDeezer } from '../import/replayDeezer';
import { readJson } from '../import/replayImport';

export interface LiveEnrichSetup {
  replayedDeezer: DeezerClient;
  tracks: FakeTrackStore;
  deps: EnrichDeps;
}

// Imports replay the recorded YouTube + Deezer data; enrichment hits the live sources.
export async function liveEnrichSetup(): Promise<LiveEnrichSetup> {
  const env = loadEnv(process.env);
  const replay = replayDeezer(
    await readJson<Record<string, unknown>>(IMPORT_EVAL.deezerSearchesFile),
  );
  const replayedDeezer = createDeezerClient({
    http: { fetch: replay.fetch, sleep: () => Promise.resolve() },
    throttle: (task) => task(),
  });
  const http = { fetch, sleep };
  const throttle = createThrottle({ minIntervalMs: DEEZER.minIntervalMs, now: Date.now, sleep });
  const tracks = new FakeTrackStore();
  const deps = buildEnrichDeps({
    http,
    tracks,
    playlists: new FakePlaylistStore(),
    store: new FakeKeyValueStore(),
    deezer: createDeezerClient({ http, throttle }),
    getsongbpmApiKey: env.getsongbpmApiKey,
  });

  return { replayedDeezer, tracks, deps };
}
