import { apiErrorBodySchema, manualMatchResponseSchema } from '@beatswipe/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../app/createApp';
import { type FakeImportDeps, fakeImportDeps, strictReplies } from '../import/fakeImportDeps';
import { FakeDeezerClient, fakeDeezerTrack } from '../sources/deezer/FakeDeezerClient';
import { FakeYoutubeClient, fakePlaylistVideo } from '../sources/youtube/FakeYoutubeClient';

const playlistUrl = 'https://www.youtube.com/playlist?list=PL1';
const cash = fakePlaylistVideo();
const mystery = fakePlaylistVideo({ position: 2, videoId: 'vid2', title: 'Hurt cover by a fan' });
const deanTrack = fakeDeezerTrack({
  deezerId: 3503857201,
  isrc: 'GBUM72500001',
  artist: 'Olivia Dean',
  title: 'Man I Need',
  titleShort: 'Man I Need',
  durationSec: 218,
});

function catalog() {
  return new FakeDeezerClient(
    strictReplies([
      { artist: 'Johnny Cash', title: 'Hurt', reply: [fakeDeezerTrack()] },
      { artist: 'Olivia Dean', title: 'Man I Need', reply: [deanTrack] },
    ]),
  );
}

async function importedApp(deps: FakeImportDeps) {
  const app = createApp({ healthChecks: [], pingTimeoutMs: 50, importDeps: deps });
  const imported = await request(app).post('/api/playlists/import').send({ url: playlistUrl });
  const { playlistId } = imported.body as { playlistId: string };

  return { app, playlistId };
}

function setup() {
  const youtube = new FakeYoutubeClient({ videos: [cash, mystery], unavailableIds: [] });

  return fakeImportDeps({ youtube, deezer: catalog() });
}

function manual(playlistId: string, body: object) {
  return { path: `/api/playlists/${playlistId}/tracks/manual`, body };
}

describe('POST /api/playlists/:id/tracks/manual', () => {
  it('fixes an unmatched video and counts it', async () => {
    const { app, playlistId } = await importedApp(setup());
    const call = manual(playlistId, {
      videoId: 'vid2',
      artist: 'Olivia Dean',
      title: 'Man I Need',
    });
    const response = await request(app).post(call.path).send(call.body);

    expect(response.status).toBe(200);
    const body = manualMatchResponseSchema.parse(response.body);
    expect(body.video.match).toMatchObject({ status: 'matched', via: 'manual' });
    expect(body.video.artist).not.toBe('Olivia Dean');
    expect(body.video.title).not.toBe('Man I Need');
    expect(body.summary).toMatchObject({ matched: 2, unmatched: 0 });
  });

  it('a re-import keeps the manual match', async () => {
    const deps = setup();
    const { app, playlistId } = await importedApp(deps);
    const call = manual(playlistId, {
      videoId: 'vid2',
      artist: 'Olivia Dean',
      title: 'Man I Need',
    });
    await request(app).post(call.path).send(call.body);
    deps.deezer = new FakeDeezerClient(
      strictReplies([{ artist: 'Johnny Cash', title: 'Hurt', reply: [fakeDeezerTrack()] }]),
    );
    const again = await request(
      createApp({ healthChecks: [], pingTimeoutMs: 50, importDeps: deps }),
    )
      .post('/api/playlists/import')
      .send({ url: playlistUrl });

    expect(again.body).toMatchObject({ playlistId, summary: { matched: 2 } });
    const videos = (again.body as { videos: Array<{ match: { via: string } }> }).videos;
    expect(videos[1]?.match.via).toBe('manual');
    expect(deps.playlists.playlists.size).toBe(1);
  });

  it('manual match to a song already in the playlist is a duplicate', async () => {
    const { app, playlistId } = await importedApp(setup());
    const call = manual(playlistId, { videoId: 'vid2', artist: 'Johnny Cash', title: 'Hurt' });
    const response = await request(app).post(call.path).send(call.body);

    expect(response.body).toMatchObject({
      video: { match: { status: 'duplicate', via: 'manual' } },
      summary: { matched: 1, duplicates: 1 },
    });
  });

  it('404 for a malformed playlist id, not 500', async () => {
    const { app } = await importedApp(setup());
    const call = manual('not-an-id', {
      videoId: 'vid2',
      artist: 'Olivia Dean',
      title: 'Man I Need',
    });
    const response = await request(app).post(call.path).send(call.body);

    expect(response.status).toBe(404);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('PLAYLIST_NOT_FOUND');
  });

  it('404 VIDEO_NOT_FOUND for a video not in the playlist', async () => {
    const { app, playlistId } = await importedApp(setup());
    const call = manual(playlistId, {
      videoId: 'nope',
      artist: 'Olivia Dean',
      title: 'Man I Need',
    });
    const response = await request(app).post(call.path).send(call.body);

    expect(response.status).toBe(404);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('VIDEO_NOT_FOUND');
  });

  it('422 NO_MATCH when Deezer has nothing', async () => {
    const { app, playlistId } = await importedApp(setup());
    const call = manual(playlistId, { videoId: 'vid2', artist: 'Nobody', title: 'Nothing' });
    const response = await request(app).post(call.path).send(call.body);

    expect(response.status).toBe(422);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('NO_MATCH');
  });

  it('400 VALIDATION for an empty artist', async () => {
    const { app, playlistId } = await importedApp(setup());
    const call = manual(playlistId, { videoId: 'vid2', artist: '  ', title: 'Man I Need' });
    const response = await request(app).post(call.path).send(call.body);

    expect(response.status).toBe(400);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('VALIDATION');
  });
});
