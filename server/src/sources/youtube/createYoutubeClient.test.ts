import { describe, expect, it } from 'vitest';

import type { HttpDeps } from '../../types/http.types';
import { createYoutubeClient } from './createYoutubeClient';
import { errorBody, playlistItemsBody, videosBody } from './youtube.fixtures';
import { YoutubeError } from './YoutubeError';

const apiKey = 'SECRET_KEY';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

function clientWith(replies: Array<Response | Error>) {
  const requested: URL[] = [];
  const http: HttpDeps = {
    fetch: (input) => {
      requested.push(new URL(input instanceof Request ? input.url : input.toString()));
      const reply = replies.shift() ?? new Error('no reply queued');

      return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply);
    },
    sleep: () => Promise.resolve(),
  };

  return { client: createYoutubeClient({ apiKey, http }), requested };
}

async function errorOf(work: Promise<unknown>): Promise<YoutubeError> {
  const error: unknown = await work.catch((caught: unknown) => caught);
  if (!(error instanceof YoutubeError)) {
    throw new Error('expected a YoutubeError');
  }

  return error;
}

describe('createYoutubeClient', () => {
  it('returns videos in playlist order with durations', async () => {
    const { client } = clientWith([
      json(200, playlistItemsBody(['b', 'a'])),
      json(
        200,
        videosBody([
          { id: 'a', title: 'A' },
          { id: 'b', title: 'B', duration: 'PT1M5S' },
        ]),
      ),
    ]);
    const result = await client.getPlaylistVideos('PL1');

    expect(
      result.videos.map((video) => [video.position, video.videoId, video.durationSec]),
    ).toEqual([
      [1, 'b', 65],
      [2, 'a', 210],
    ]);
    expect(result.videos[0]).toMatchObject({ title: 'B', channelTitle: 'Some Channel' });
  });

  it('asks for the first 50 only and ignores nextPageToken', async () => {
    const { client, requested } = clientWith([
      json(200, playlistItemsBody(['a'])),
      json(200, videosBody([{ id: 'a', title: 'A' }])),
    ]);
    await client.getPlaylistVideos('PL1');
    const playlistCalls = requested.filter((url) => url.pathname.endsWith('/playlistItems'));

    expect(playlistCalls).toHaveLength(1);
    expect(playlistCalls[0]?.searchParams.get('maxResults')).toBe('50');
    expect(playlistCalls[0]?.searchParams.get('playlistId')).toBe('PL1');
  });

  it('lists private and deleted videos as unavailable', async () => {
    const { client } = clientWith([
      json(200, playlistItemsBody(['a', 'gone', 'b'])),
      json(
        200,
        videosBody([
          { id: 'a', title: 'A' },
          { id: 'b', title: 'B' },
        ]),
      ),
    ]);
    const result = await client.getPlaylistVideos('PL1');

    expect(result.unavailableIds).toEqual(['gone']);
    expect(result.videos.map((video) => video.position)).toEqual([1, 3]);
  });

  it('keeps the first of a duplicated video', async () => {
    const { client, requested } = clientWith([
      json(200, playlistItemsBody(['a', 'b', 'a'])),
      json(
        200,
        videosBody([
          { id: 'a', title: 'A' },
          { id: 'b', title: 'B' },
        ]),
      ),
    ]);
    const result = await client.getPlaylistVideos('PL1');

    expect(result.videos.map((video) => video.videoId)).toEqual(['a', 'b']);
    expect(requested[1]?.searchParams.get('id')).toBe('a,b');
  });

  it('maps a 404 playlist to playlistNotFound', async () => {
    const { client } = clientWith([json(404, errorBody(404, 'playlistNotFound'))]);
    const error = await errorOf(client.getPlaylistVideos('PLprivate'));

    expect(error.kind).toBe('playlistNotFound');
  });

  it('maps a 403 quota error to upstream', async () => {
    const { client } = clientWith([json(403, errorBody(403, 'quotaExceeded'))]);

    expect((await errorOf(client.getPlaylistVideos('PL1'))).kind).toBe('upstream');
  });

  it('maps a failing videos call to upstream', async () => {
    const { client } = clientWith([
      json(200, playlistItemsBody(['a'])),
      json(400, errorBody(400, 'keyInvalid')),
    ]);

    expect((await errorOf(client.getPlaylistVideos('PL1'))).kind).toBe('upstream');
  });

  it('maps a malformed body to upstream', async () => {
    const { client } = clientWith([json(200, { items: [{ nope: true }] })]);

    expect((await errorOf(client.getPlaylistVideos('PL1'))).kind).toBe('upstream');
  });

  it('skips the videos call for an empty playlist', async () => {
    const { client, requested } = clientWith([json(200, playlistItemsBody([]))]);
    const result = await client.getPlaylistVideos('PL1');

    expect(result).toEqual({ videos: [], unavailableIds: [] });
    expect(requested).toHaveLength(1);
  });

  it('never leaks the api key in an error message', async () => {
    const { client } = clientWith([new TypeError(`fetch failed ${apiKey}`), new TypeError(apiKey)]);
    const error = await errorOf(client.getPlaylistVideos('PL1'));

    expect(error.kind).toBe('upstream');
    expect(error.message).not.toContain(apiKey);
  });

  it('maps a 403 playlistItemsNotAccessible to playlistNotFound, not a retry', async () => {
    const { client } = clientWith([json(403, errorBody(403, 'playlistItemsNotAccessible'))]);

    expect((await errorOf(client.getPlaylistVideos('PLprivate'))).kind).toBe('playlistNotFound');
  });

  it('keeps a quota error as upstream even though it is a 403', async () => {
    const { client } = clientWith([json(403, errorBody(403, 'quotaExceeded'))]);

    expect((await errorOf(client.getPlaylistVideos('PL1'))).kind).toBe('upstream');
  });

  it('maps a 400 invalid playlist id to playlistNotFound', async () => {
    const { client } = clientWith([json(400, errorBody(400, 'invalid'))]);

    expect((await errorOf(client.getPlaylistVideos('PLbadshape'))).kind).toBe('playlistNotFound');
  });

  it('keeps a bad api key as upstream', async () => {
    const { client } = clientWith([json(400, errorBody(400, 'keyInvalid'))]);

    expect((await errorOf(client.getPlaylistVideos('PL1'))).kind).toBe('upstream');
  });

  it('names the YouTube status and reason so the server log says why', async () => {
    const { client } = clientWith([json(403, errorBody(403, 'quotaExceeded'))]);
    const error = await errorOf(client.getPlaylistVideos('PL1'));

    expect(error.message).toBe('YouTube playlistItems returned 403 (quotaExceeded)');
  });

  it('reads view counts as numbers and leaves hidden ones unknown, not 0', async () => {
    const { client, requested } = clientWith([
      json(200, playlistItemsBody(['a', 'b', 'c'])),
      json(
        200,
        videosBody([
          { id: 'a', title: 'A', viewCount: '12000000' },
          { id: 'b', title: 'B' },
          { id: 'c', title: 'C', viewCount: '' },
        ]),
      ),
    ]);
    const result = await client.getPlaylistVideos('PL1');

    expect(requested[1]?.searchParams.get('part')).toBe('snippet,contentDetails,statistics');
    expect(result.videos.map((video) => video.viewCount)).toEqual([12000000, null, null]);
  });
});
