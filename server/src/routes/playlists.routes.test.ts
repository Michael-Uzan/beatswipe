import { apiErrorBodySchema, importPlaylistResponseSchema } from '@beatswipe/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { fakeAppDeps } from '../app/fakeAppDeps';
import { createApp } from '../app/createApp';
import { FakeKeyValueStore } from '../cache/FakeKeyValueStore';
import { type FakeImportDeps, fakeImportDeps, strictReplies } from '../import/fakeImportDeps';
import { DeezerError } from '../sources/deezer/DeezerError';
import { FakeDeezerClient, fakeDeezerTrack } from '../sources/deezer/FakeDeezerClient';
import { withDeezerCache } from '../sources/deezer/withDeezerCache';
import { FakeYoutubeClient, fakePlaylistVideo } from '../sources/youtube/FakeYoutubeClient';
import { withYoutubeCache } from '../sources/youtube/withYoutubeCache';
import { YoutubeError } from '../sources/youtube/YoutubeError';

const route = '/api/playlists/import';
const playlistUrl = 'https://music.youtube.com/playlist?list=PL1';

function appWith(youtube: FakeYoutubeClient, deps: Partial<FakeImportDeps> = {}) {
  const importDeps = fakeImportDeps({ youtube, ...deps });

  return createApp(fakeAppDeps({ importDeps }));
}

const cash = fakePlaylistVideo();
const dean = fakePlaylistVideo({
  position: 2,
  videoId: 'vid2',
  title: 'Olivia Dean - Man I Need (Official Video)',
  durationSec: 184,
});
const unknown = fakePlaylistVideo({ position: 3, videoId: 'vid3', title: 'Nobody - Nothing Here' });
const deanTrack = fakeDeezerTrack({
  deezerId: 3503857201,
  isrc: 'GBUM72500001',
  artist: 'Olivia Dean',
  title: 'Man I Need',
  titleShort: 'Man I Need',
  durationSec: 184,
});

function catalog() {
  return new FakeDeezerClient(
    strictReplies([
      { artist: 'Johnny Cash', title: 'Hurt', reply: [fakeDeezerTrack()] },
      { artist: 'Olivia Dean', title: 'Man I Need', reply: [deanTrack] },
    ]),
  );
}

describe('POST /api/playlists/import', () => {
  it('imports a playlist and returns parsed artist and title', async () => {
    const youtube = new FakeYoutubeClient({ videos: [fakePlaylistVideo()], unavailableIds: [] });
    const response = await request(appWith(youtube)).post(route).send({ url: playlistUrl });

    expect(response.status).toBe(200);
    const body = importPlaylistResponseSchema.parse(response.body);
    expect(body.videos[0]).toMatchObject({ artist: 'Johnny Cash', title: 'Hurt' });
  });

  it('400 VALIDATION for a missing url', async () => {
    const response = await request(appWith(new FakeYoutubeClient())).post(route).send({});

    expect(response.status).toBe(400);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('VALIDATION');
  });

  it('400 VALIDATION for a watch url with no playlist', async () => {
    const youtube = new FakeYoutubeClient();
    const response = await request(appWith(youtube))
      .post(route)
      .send({ url: 'https://www.youtube.com/watch?v=abc' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION',
        message: 'Paste a public YouTube or YouTube Music playlist link',
      },
    });
    expect(youtube.calls).toHaveLength(0);
  });

  it('400 VALIDATION for a Watch Later link', async () => {
    const response = await request(appWith(new FakeYoutubeClient()))
      .post(route)
      .send({ url: 'https://www.youtube.com/playlist?list=WL' });

    expect(response.status).toBe(400);
  });

  it('404 PLAYLIST_NOT_FOUND for a private playlist', async () => {
    const youtube = new FakeYoutubeClient(new YoutubeError('playlistNotFound', 'nope'));
    const response = await request(appWith(youtube)).post(route).send({ url: playlistUrl });

    expect(response.status).toBe(404);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('PLAYLIST_NOT_FOUND');
  });

  it('502 UPSTREAM_ERROR when YouTube fails, without the api key', async () => {
    const youtube = new FakeYoutubeClient(
      new YoutubeError('upstream', 'YouTube failed key=SECRET'),
    );
    const response = await request(appWith(youtube)).post(route).send({ url: playlistUrl });

    expect(response.status).toBe(502);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('UPSTREAM_ERROR');
    expect(response.text).not.toContain('SECRET');
  });

  it('returns 200 with no videos when every video is unavailable', async () => {
    const youtube = new FakeYoutubeClient({ videos: [], unavailableIds: ['a', 'b'] });
    const response = await request(appWith(youtube)).post(route).send({ url: playlistUrl });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ videos: [], unavailable: ['a', 'b'] });
  });

  it('imports, matches and saves the playlist', async () => {
    const youtube = new FakeYoutubeClient({ videos: [cash, dean, unknown], unavailableIds: [] });
    const deps = fakeImportDeps({ youtube, deezer: catalog() });
    const app = createApp(fakeAppDeps({ importDeps: deps }));
    const response = await request(app).post(route).send({ url: playlistUrl });

    expect(response.status).toBe(200);
    const body = importPlaylistResponseSchema.parse(response.body);
    expect(body.summary).toEqual({
      videos: 3,
      matched: 2,
      unmatched: 1,
      duplicates: 0,
      lookupFailed: 0,
    });
    expect(body.videos[2]?.match).toEqual({
      status: 'unmatched',
      via: null,
      score: null,
      track: null,
    });
    expect([...deps.tracks.records.keys()].sort()).toEqual(['GBUM72500001', 'USDJ20200650']);
    expect(deps.playlists.playlists.size).toBe(1);
  });

  it('imports when every cache call fails', async () => {
    const store = new FakeKeyValueStore();
    store.failing = true;
    const youtube = new FakeYoutubeClient({ videos: [cash, dean], unavailableIds: [] });
    const deps = {
      ...fakeImportDeps(),
      youtube: withYoutubeCache(youtube, store),
      deezer: withDeezerCache(catalog(), store),
    };
    const app = createApp(fakeAppDeps({ importDeps: deps }));
    const response = await request(app).post(route).send({ url: playlistUrl });

    expect(response.status).toBe(200);
    expect(importPlaylistResponseSchema.parse(response.body).summary.matched).toBe(2);
  });

  it('a second import of the same playlist returns the same playlistId', async () => {
    const youtube = new FakeYoutubeClient({ videos: [cash], unavailableIds: [] });
    const app = appWith(youtube, { deezer: catalog() });
    const first = await request(app).post(route).send({ url: playlistUrl });
    const second = await request(app).post(route).send({ url: playlistUrl });

    expect(second.body).toMatchObject({
      playlistId: (first.body as { playlistId: string }).playlistId,
    });
  });

  it('same song in two videos counts once', async () => {
    const lyrics = fakePlaylistVideo({
      position: 2,
      videoId: 'vid2',
      title: 'Johnny Cash - Hurt (Lyrics)',
    });
    const youtube = new FakeYoutubeClient({ videos: [cash, lyrics], unavailableIds: [] });
    const response = await request(appWith(youtube, { deezer: catalog() }))
      .post(route)
      .send({ url: playlistUrl });

    expect(response.body).toMatchObject({ summary: { videos: 2, matched: 1, duplicates: 1 } });
  });

  it('502 UPSTREAM_ERROR naming Deezer when every lookup fails', async () => {
    const down = new DeezerError('deezer search failed');
    const deezer = new FakeDeezerClient(
      strictReplies([
        { artist: 'Johnny Cash', title: 'Hurt', reply: down },
        { artist: 'Olivia Dean', title: 'Man I Need', reply: down },
      ]),
    );
    const deps = fakeImportDeps({
      youtube: new FakeYoutubeClient({ videos: [cash, dean], unavailableIds: [] }),
      deezer,
    });
    const app = createApp(fakeAppDeps({ importDeps: deps }));
    const response = await request(app).post(route).send({ url: playlistUrl });

    expect(response.status).toBe(502);
    expect(response.body).toEqual({
      error: { code: 'UPSTREAM_ERROR', message: 'Deezer is not answering right now, try again' },
    });
    expect(deps.playlists.playlists.size).toBe(0);
    expect(deps.tracks.records.size).toBe(0);
  });

  it('an empty playlist imports with zero matches and no Deezer call', async () => {
    const deezer = new FakeDeezerClient();
    const youtube = new FakeYoutubeClient({ videos: [], unavailableIds: ['a'] });
    const response = await request(appWith(youtube, { deezer }))
      .post(route)
      .send({ url: playlistUrl });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      summary: { videos: 0, matched: 0, unmatched: 0, duplicates: 0, lookupFailed: 0 },
    });
    expect(deezer.queries).toHaveLength(0);
  });
});
