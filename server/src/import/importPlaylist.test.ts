import type { VideoMatch } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { AppError } from '../app/AppError';
import { FakeYoutubeClient, fakePlaylistVideo } from '../sources/youtube/FakeYoutubeClient';
import { fakeImportDeps } from './fakeImportDeps';
import { YoutubeError } from '../sources/youtube/YoutubeError';
import { importPlaylist } from './importPlaylist';

const url = 'https://www.youtube.com/playlist?list=PL1';

async function appErrorOf(work: Promise<unknown>): Promise<AppError> {
  const error: unknown = await work.catch((caught: unknown) => caught);
  if (!(error instanceof AppError)) {
    throw new Error('expected an AppError');
  }

  return error;
}

describe('importPlaylist', () => {
  it('parses each video and keeps playlist positions', async () => {
    const youtube = new FakeYoutubeClient({
      videos: [fakePlaylistVideo({ position: 2 })],
      unavailableIds: ['gone'],
    });
    const result = await importPlaylist(url, fakeImportDeps({ youtube }));

    expect(youtube.calls).toEqual(['PL1']);
    expect(result).toMatchObject({
      playlistId: 'pl1',
      source: 'youtube',
      sourceId: 'PL1',
      videos: [
        {
          position: 2,
          videoId: 'vid1',
          rawTitle: 'Johnny Cash - Hurt (Official Video)',
          channelTitle: 'JohnnyCashVEVO',
          durationSec: 218,
          artist: 'Johnny Cash',
          title: 'Hurt',
          releaseYear: null,
          rule: 'separator',
        },
      ],
      unavailable: ['gone'],
    });
  });

  it('does not drop the view count between YouTube and the stored video', async () => {
    const youtube = new FakeYoutubeClient({
      videos: [fakePlaylistVideo({ viewCount: 12000000 })],
      unavailableIds: [],
    });
    const result = await importPlaylist(url, fakeImportDeps({ youtube }));

    expect(result.videos[0]?.viewCount).toBe(12000000);
  });

  it('does not call YouTube for an unsupported link', async () => {
    const youtube = new FakeYoutubeClient();
    const error = await appErrorOf(
      importPlaylist('https://www.youtube.com/watch?v=x', fakeImportDeps({ youtube })),
    );

    expect(error).toMatchObject({ code: 'VALIDATION', status: 400 });
    expect(youtube.calls).toHaveLength(0);
  });

  it('turns a missing playlist into a 404 app error', async () => {
    const youtube = new FakeYoutubeClient(new YoutubeError('playlistNotFound', 'nope'));

    expect(await appErrorOf(importPlaylist(url, fakeImportDeps({ youtube })))).toMatchObject({
      code: 'PLAYLIST_NOT_FOUND',
      status: 404,
    });
  });

  it('turns a YouTube outage into a 502 app error', async () => {
    const youtube = new FakeYoutubeClient(new YoutubeError('upstream', 'down'));

    expect(await appErrorOf(importPlaylist(url, fakeImportDeps({ youtube })))).toMatchObject({
      code: 'UPSTREAM_ERROR',
      status: 502,
    });
  });

  it('keeps the YouTube status and reason for the server log, not the client', async () => {
    const reason = 'YouTube playlistItems returned 403 (quotaExceeded)';
    const youtube = new FakeYoutubeClient(new YoutubeError('upstream', reason));
    const error = await appErrorOf(importPlaylist(url, fakeImportDeps({ youtube })));

    expect(error.logDetail).toBe(reason);
    expect(error.message).not.toContain('quotaExceeded');
  });

  it('keeps a manual fix saved while the re-import was matching', async () => {
    const youtube = new FakeYoutubeClient({ videos: [fakePlaylistVideo()], unavailableIds: [] });
    const deps = fakeImportDeps({ youtube });
    const { playlistId } = await importPlaylist(url, deps);
    const manual: VideoMatch = {
      status: 'matched',
      via: 'manual',
      score: 0.9,
      track: { isrc: 'X1', deezerId: 1, artist: 'A', title: 'T', durationSec: 216 },
    };
    deps.deezer.search = async () => {
      await deps.playlists.setVideoMatch(playlistId, 'vid1', manual);

      return [];
    };
    const result = await importPlaylist(url, deps);

    expect(result.videos[0]?.match).toEqual(manual);
  });
});
