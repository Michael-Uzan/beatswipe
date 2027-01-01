import type { VideoMatch } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { DeezerError } from '../sources/deezer/DeezerError';
import { FakeDeezerClient, fakeDeezerTrack } from '../sources/deezer/FakeDeezerClient';
import type { MatchLookup, ParsedVideo } from '../types/import.types';
import { strictReplies } from './fakeImportDeps';
import { matchVideos } from './matchVideos';

function parsed(videoId: string, artist: string, title: string): ParsedVideo {
  return {
    position: 1,
    videoId,
    rawTitle: `${artist} - ${title}`,
    channelTitle: 'ch',
    durationSec: 216,
    viewCount: null,
    artist,
    title,
    releaseYear: null,
    rule: 'separator',
  };
}

function lookupOf(deezer: FakeDeezerClient, errors: DeezerError[] = []): MatchLookup {
  return {
    deezer,
    onLookupError: (error) => {
      errors.push(error);
    },
  };
}

const manual: VideoMatch = {
  status: 'matched',
  via: 'manual',
  score: 0.9,
  track: { isrc: 'GBUM71029604', deezerId: 7, artist: 'Adele', title: 'Hello', durationSec: 295 },
};

describe('matchVideos', () => {
  it('reuses a kept manual match without searching', async () => {
    const deezer = new FakeDeezerClient();
    const result = await matchVideos(
      [parsed('v1', 'Unknown', 'Song')],
      lookupOf(deezer),
      new Map([['v1', manual]]),
    );

    expect(result.videos[0]?.match).toEqual(manual);
    expect(result.tracks).toEqual([]);
    expect(deezer.queries).toHaveLength(0);
  });

  it('one Deezer failure marks only that video lookupFailed', async () => {
    const deezer = new FakeDeezerClient(
      strictReplies([
        { artist: 'Johnny Cash', title: 'Hurt', reply: [fakeDeezerTrack()] },
        { artist: 'Adele', title: 'Hello', reply: new DeezerError('deezer search failed') },
      ]),
    );
    const videos = [parsed('v1', 'Johnny Cash', 'Hurt'), parsed('v2', 'Adele', 'Hello')];
    const result = await matchVideos(videos, lookupOf(deezer), new Map());

    expect(result.videos.map((video) => video.match.status)).toEqual(['matched', 'lookupFailed']);
    expect(result.tracks.map((track) => track.isrc)).toEqual(['USDJ20200650']);
  });

  it('does not swallow a bug that is not a Deezer failure', async () => {
    const deezer = new FakeDeezerClient(
      strictReplies([{ artist: 'Johnny Cash', title: 'Hurt', reply: new TypeError('bug') }]),
    );

    await expect(
      matchVideos([parsed('v1', 'Johnny Cash', 'Hurt')], lookupOf(deezer), new Map()),
    ).rejects.toThrow('bug');
  });

  it('a deezer failure on re-import keeps the earlier match', async () => {
    const deezer = new FakeDeezerClient(
      strictReplies([
        { artist: 'Adele', title: 'Hello', reply: new DeezerError('deezer search failed') },
      ]),
    );
    const earlier: VideoMatch = { ...manual, via: 'strict' };
    const result = await matchVideos(
      [parsed('v1', 'Adele', 'Hello')],
      lookupOf(deezer),
      new Map(),
      new Map([['v1', earlier]]),
    );

    expect(result.videos[0]?.match).toEqual(earlier);
  });

  it('a deezer failure reports its cause before marking lookupFailed', async () => {
    const cause = Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' });
    const failure = new DeezerError('deezer search failed', { cause });
    const deezer = new FakeDeezerClient(
      strictReplies([{ artist: 'Adele', title: 'Hello', reply: failure }]),
    );
    const errors: DeezerError[] = [];
    const result = await matchVideos(
      [parsed('v1', 'Adele', 'Hello')],
      lookupOf(deezer, errors),
      new Map(),
    );

    expect(errors).toEqual([failure]);
    expect(errors[0]?.cause).toBe(cause);
    expect(result.videos[0]?.match.status).toBe('lookupFailed');
  });
});
