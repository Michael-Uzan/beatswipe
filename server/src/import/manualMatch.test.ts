import type { VideoMatch } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { AppError } from '../app/AppError';
import { DeezerError } from '../sources/deezer/DeezerError';
import { FakeDeezerClient, fakeDeezerTrack } from '../sources/deezer/FakeDeezerClient';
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

  it('does not undo a change another request saved meanwhile', async () => {
    const videos = [fakePlaylistVideo(), fakePlaylistVideo({ position: 2, videoId: 'vid2' })];
    const deps = fakeImportDeps({ youtube: new FakeYoutubeClient({ videos, unavailableIds: [] }) });
    const { playlistId } = await importPlaylist('https://www.youtube.com/playlist?list=PL1', deps);
    const adele = fakeDeezerTrack({ isrc: 'GBUM71029604', artist: 'Adele', title: 'Hello' });
    deps.deezer = new FakeDeezerClient(
      strictReplies([{ artist: 'Adele', title: 'Hello', reply: [adele] }]),
    );
    const meanwhile: VideoMatch = {
      status: 'matched',
      via: 'manual',
      score: 1,
      track: { isrc: 'X2', deezerId: 2, artist: 'B', title: 'C', durationSec: 216 },
    };
    const readPlaylist = deps.playlists.findById.bind(deps.playlists);
    deps.playlists.findById = async (id) => {
      const snapshot = await readPlaylist(id);
      await deps.playlists.setVideoMatch(id, 'vid2', meanwhile);

      return snapshot;
    };
    await manualMatch(playlistId, { videoId: 'vid1', artist: 'Adele', title: 'Hello' }, deps);
    const saved = await readPlaylist(playlistId);

    expect(saved?.videos[1]?.match).toEqual(meanwhile);
    expect(saved?.videos[0]?.match.track?.isrc).toBe('GBUM71029604');
  });
});
