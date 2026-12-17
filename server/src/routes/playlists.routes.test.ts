import { apiErrorBodySchema, importPlaylistResponseSchema } from '@beatswipe/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../app/createApp';
import { FakeYoutubeClient, fakePlaylistVideo } from '../sources/youtube/FakeYoutubeClient';
import { YoutubeError } from '../sources/youtube/YoutubeError';

const route = '/api/playlists/import';
const playlistUrl = 'https://music.youtube.com/playlist?list=PL1';

function appWith(youtube: FakeYoutubeClient) {
  return createApp({ healthChecks: [], pingTimeoutMs: 50, youtube });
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
});
