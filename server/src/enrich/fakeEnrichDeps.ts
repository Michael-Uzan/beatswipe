import { FakeKeyValueStore } from '../cache/FakeKeyValueStore';
import { FakePlaylistStore } from '../db/FakePlaylistStore';
import { FakeTrackStore } from '../db/FakeTrackStore';
import { FakeDeezerClient } from '../sources/deezer/FakeDeezerClient';
import { FakeGetsongbpmClient } from '../sources/getsongbpm/FakeGetsongbpmClient';
import { FakeLrclibClient } from '../sources/lrclib/FakeLrclibClient';
import { FakeMusicbrainzClient } from '../sources/musicbrainz/FakeMusicbrainzClient';
import { FakeWikipediaClient } from '../sources/wikipedia/FakeWikipediaClient';
import type { EnrichSource } from '@beatswipe/shared';

import type { EnrichDeps } from '../types/enrich.types';
import { rawLyricsCache } from './rawLyricsCache';

export interface FakeEnrichDeps extends EnrichDeps {
  musicbrainz: FakeMusicbrainzClient;
  deezer: FakeDeezerClient;
  tempo: FakeGetsongbpmClient | null;
  wikipedia: FakeWikipediaClient;
  lrclib: FakeLrclibClient;
  tracks: FakeTrackStore;
  playlists: FakePlaylistStore;
  redis: FakeKeyValueStore;
  sourceErrors: Array<{ source: EnrichSource; error: unknown }>;
}

export const ENRICH_NOW = new Date('2026-12-20T10:00:00Z');

// Test helper: every enrich dependency as a fake; pass only what the test cares about.
export function fakeEnrichDeps(overrides: Partial<FakeEnrichDeps> = {}): FakeEnrichDeps {
  const redis = overrides.redis ?? new FakeKeyValueStore();
  const sourceErrors: FakeEnrichDeps['sourceErrors'] = [];

  return {
    musicbrainz: new FakeMusicbrainzClient(),
    deezer: new FakeDeezerClient(),
    tempo: new FakeGetsongbpmClient(),
    wikipedia: new FakeWikipediaClient(),
    lrclib: new FakeLrclibClient(),
    lyricsCache: rawLyricsCache(redis),
    tracks: new FakeTrackStore(),
    playlists: new FakePlaylistStore(),
    now: () => ENRICH_NOW,
    onSourceError: (source, error) => {
      sourceErrors.push({ source, error });
    },
    redis,
    sourceErrors,
    ...overrides,
  };
}
