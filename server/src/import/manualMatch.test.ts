import { describe, expect, it } from 'vitest';

import { AppError } from '../app/AppError';
import { DeezerError } from '../sources/deezer/DeezerError';
import { FakeDeezerClient } from '../sources/deezer/FakeDeezerClient';
import { FakeYoutubeClient, fakePlaylistVideo } from '../sources/youtube/FakeYoutubeClient';
import { fakeImportDeps, strictReplies } from './fakeImportDeps';
import { importPlaylist } from './importPlaylist';
import { manualMatch } from './manualMatch';

describe('manualMatch', () => {
  it('turns a Deezer outage into a 502 naming Deezer, and saves nothing', async () => {
    const youtube = new FakeYoutubeClient({ videos: [fakePlaylistVideo()], unavailableIds: [] });
    const deps = fakeImportDeps({ youtube });
    const { playlistId } = await importPlaylist('https://www.youtube.com/playlist?list=PL1', deps);
    deps.deezer = new FakeDeezerClient(
      strictReplies([
        { artist: 'Adele', title: 'Hello', reply: new DeezerError('deezer search failed') },
      ]),
    );
    const before = JSON.stringify(await deps.playlists.findById(playlistId));
    const error: unknown = await manualMatch(
      playlistId,
      { videoId: 'vid1', artist: 'Adele', title: 'Hello' },
      deps,
    ).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      status: 502,
      message: 'Deezer is not answering right now, try again',
    });
    expect(JSON.stringify(await deps.playlists.findById(playlistId))).toBe(before);
  });
});
