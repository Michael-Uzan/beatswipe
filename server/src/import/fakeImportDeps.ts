import type { DeezerError } from '../sources/deezer/DeezerError';
import type { DeezerTrack } from '../types/deezer.types';
import type { ImportDeps } from '../types/import.types';
import { FakePlaylistStore } from '../db/FakePlaylistStore';
import { FakeTrackStore } from '../db/FakeTrackStore';
import { FakeDeezerClient } from '../sources/deezer/FakeDeezerClient';
import { FakeYoutubeClient } from '../sources/youtube/FakeYoutubeClient';
import { strictQuery } from './deezerQuery';

export interface FakeImportDeps extends ImportDeps {
  youtube: FakeYoutubeClient;
  deezer: FakeDeezerClient;
  playlists: FakePlaylistStore;
  tracks: FakeTrackStore;
  lookupErrors: DeezerError[];
}

export const FAKE_NOW = new Date('2026-12-18T10:00:00Z');

// Test helper: every import dependency as a fake; pass only what the test cares about.
export function fakeImportDeps(overrides: Partial<FakeImportDeps> = {}): FakeImportDeps {
  const lookupErrors: DeezerError[] = [];

  return {
    youtube: new FakeYoutubeClient(),
    deezer: new FakeDeezerClient(),
    playlists: new FakePlaylistStore(),
    tracks: new FakeTrackStore(),
    now: () => FAKE_NOW,
    onLookupError: (error) => {
      lookupErrors.push(error);
    },
    lookupErrors,
    ...overrides,
  };
}

interface StrictReply {
  artist: string;
  title: string;
  reply: DeezerTrack[] | Error;
}

// Deezer replies keyed the way matchTrack asks first (strict query).
export function strictReplies(replies: StrictReply[]): Record<string, DeezerTrack[] | Error> {
  const entries = replies.map(({ artist, title, reply }) => [
    strictQuery({ artist, title, durationSec: 0 }),
    reply,
  ]);

  return Object.fromEntries(entries) as Record<string, DeezerTrack[] | Error>;
}
