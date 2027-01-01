import {
  apiErrorBodySchema,
  enrichPlaylistResponseSchema,
  type VideoMatch,
} from '@beatswipe/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { fakeAppDeps } from '../app/fakeAppDeps';
import { createApp } from '../app/createApp';
import { HURT_ISRC, hurtRecord, hurtSources } from '../enrich/enrichTrack.fixtures';
import type { NewPlaylist } from '../types/store.types';

const hurtMatch: VideoMatch = {
  status: 'matched',
  via: 'strict',
  score: 1,
  track: {
    isrc: HURT_ISRC,
    deezerId: 128846783,
    artist: 'Johnny Cash',
    title: 'Hurt',
    durationSec: 216,
  },
};

function playlist(): NewPlaylist {
  const video = {
    position: 1,
    videoId: 'vid1',
    rawTitle: 'Johnny Cash - Hurt',
    channelTitle: 'Johnny Cash',
    durationSec: 216,
    viewCount: null,
    artist: 'Johnny Cash',
    title: 'Hurt',
    releaseYear: null,
    rule: 'separator' as const,
    match: hurtMatch,
  };

  return {
    source: 'youtube',
    sourceId: 'PL1',
    importedAt: new Date(),
    videos: [video],
    unavailable: [],
  };
}

async function setup(debugRoutes = true) {
  const enrichDeps = hurtSources();
  await enrichDeps.tracks.upsertMany([hurtRecord()]);
  const stored = await enrichDeps.playlists.upsert(playlist());
  const app = createApp(fakeAppDeps({ enrichDeps, debugRoutes }));

  return { app, playlistId: stored.id, enrichDeps };
}

describe('POST /api/playlists/:id/enrich', () => {
  it('enriches the quiz tracks and reports each source', async () => {
    const { app, playlistId } = await setup();
    const response = await request(app).post(`/api/playlists/${playlistId}/enrich`);

    expect(response.status).toBe(200);
    const body = enrichPlaylistResponseSchema.parse(response.body);
    expect(body.tracks).toEqual([
      {
        trackNumber: 1,
        isrc: HURT_ISRC,
        artist: 'Johnny Cash',
        title: 'Hurt',
        sources: {
          musicbrainz: 'found',
          deezerRelease: 'found',
          tempo: 'found',
          wikipedia: 'found',
          lyrics: 'found',
        },
        releaseYear: { year: 2002, trusted: true },
      },
    ]);
  });

  it('404 for an unknown playlist', async () => {
    const { app } = await setup();
    const response = await request(app).post('/api/playlists/nope/enrich');

    expect(response.status).toBe(404);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('PLAYLIST_NOT_FOUND');
  });
});

describe('GET /api/debug/tracks/:isrc', () => {
  it('shows the track and whether raw lyrics are cached', async () => {
    const { app, playlistId } = await setup();
    await request(app).post(`/api/playlists/${playlistId}/enrich`);
    const response = await request(app).get(`/api/debug/tracks/${HURT_ISRC}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ track: { isrc: HURT_ISRC }, rawLyricsCached: true });
    const body = response.body as { track: { enrichment: { lyrics: { data: object } } } };
    expect(body.track.enrichment.lyrics.data).toHaveProperty('chorusQuote');
  });

  it('404 TRACK_NOT_FOUND for an unknown isrc', async () => {
    const { app } = await setup();
    const response = await request(app).get('/api/debug/tracks/UNKNOWN');

    expect(response.status).toBe(404);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('TRACK_NOT_FOUND');
  });

  it('debug route is absent in production', async () => {
    const { app } = await setup(false);
    const response = await request(app).get(`/api/debug/tracks/${HURT_ISRC}`);

    expect(response.status).toBe(404);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('NOT_FOUND');
  });
});
