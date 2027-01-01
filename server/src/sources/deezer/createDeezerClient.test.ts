import { describe, expect, it } from 'vitest';

import type { HttpDeps, Throttle } from '../../types/http.types';
import { createDeezerClient } from './createDeezerClient';
import {
  albumBody,
  deezerErrorBody,
  deezerItem,
  mediaTrackBody,
  searchBody,
  trackBody,
} from './deezer.fixtures';

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

function fakeDeezer(bodies: unknown[]) {
  const urls: string[] = [];
  const sleeps: number[] = [];
  const throttled = { count: 0 };
  const queue = [...bodies];
  const http: HttpDeps = {
    fetch: (input) => {
      urls.push(input instanceof Request ? input.url : input.toString());
      const body = queue.shift();

      return body === undefined
        ? Promise.reject(new Error('no reply'))
        : Promise.resolve(json(body));
    },
    sleep: (ms) => {
      sleeps.push(ms);

      return Promise.resolve();
    },
  };
  const throttle: Throttle = (task) => {
    throttled.count += 1;

    return task();
  };
  const client = createDeezerClient({ http, throttle });

  return { client, urls, sleeps, throttled };
}

describe('createDeezerClient', () => {
  it('maps a search hit to a DeezerTrack', async () => {
    const { client } = fakeDeezer([searchBody([deezerItem()])]);

    await expect(client.search('Johnny Cash Hurt')).resolves.toEqual([
      {
        deezerId: 128846783,
        title: 'Hurt',
        titleShort: 'Hurt',
        artist: 'Johnny Cash',
        album: 'American IV: The Man Comes Around',
        durationSec: 216,
        isrc: 'USDJ20200650',
        rank: 806548,
      },
    ]);
  });

  it('drops tracks without an isrc or not readable', async () => {
    const items = [deezerItem({ id: 1, isrc: null }), deezerItem({ id: 2, readable: false })];
    const { client } = fakeDeezer([searchBody([...items, deezerItem({ id: 3 })])]);
    const tracks = await client.search('q');

    expect(tracks.map((track) => track.deezerId)).toEqual([3]);
  });

  it('returns [] for no results', async () => {
    const { client } = fakeDeezer([searchBody([])]);

    await expect(client.search('nothing here')).resolves.toEqual([]);
  });

  it('retries once after the quota error Deezer sends with status 200', async () => {
    const { client, urls, sleeps } = fakeDeezer([deezerErrorBody(4), searchBody([deezerItem()])]);

    await expect(client.search('q')).resolves.toHaveLength(1);
    expect(sleeps).toEqual([5000]);
    expect(urls).toHaveLength(2);
  });

  it('fails after a second quota error', async () => {
    const { client } = fakeDeezer([deezerErrorBody(4), deezerErrorBody(4)]);

    await expect(client.search('q')).rejects.toThrow('deezer search failed');
  });

  it('fails on another Deezer error code', async () => {
    const { client, urls } = fakeDeezer([deezerErrorBody(800)]);

    await expect(client.search('q')).rejects.toThrow('deezer search failed');
    expect(urls).toHaveLength(1);
  });

  it('fails on a malformed body', async () => {
    const { client } = fakeDeezer([{ data: [{ id: 'not a number' }] }]);

    await expect(client.search('q')).rejects.toThrow('deezer search failed');
  });

  it('encodes quotes, $ and & in the query', async () => {
    const { client, urls } = fakeDeezer([searchBody([])]);
    const query = 'sma$her & "x"';

    await client.search(query);

    const url = new URL(urls[0] ?? '');
    expect(url.searchParams.get('q')).toBe(query);
    expect(url.searchParams.get('limit')).toBe('10');
  });

  it('runs every request through the throttle', async () => {
    const { client, throttled } = fakeDeezer([deezerErrorBody(4), searchBody([]), searchBody([])]);

    await client.search('a');
    await client.search('b');

    expect(throttled.count).toBe(3);
  });

  it('error message does not contain the query', async () => {
    const { client } = fakeDeezer([deezerErrorBody(800)]);
    const error: unknown = await client
      .search('Johnny Cash Hurt')
      .catch((caught: unknown) => caught);

    expect((error as Error).message).not.toContain('Johnny');
  });

  it('reads the release date of a track', async () => {
    const { client, urls } = fakeDeezer([trackBody()]);

    await expect(client.getTrack(128846783)).resolves.toEqual({ releaseDate: '2013-01-15' });
    expect(urls).toEqual(['https://api.deezer.com/track/128846783']);
  });

  it('no date is null, not an error', async () => {
    const { client } = fakeDeezer([trackBody(null), trackBody('0000-00-00'), deezerErrorBody(800)]);

    await expect(client.getTrack(1)).resolves.toEqual({ releaseDate: null });
    await expect(client.getTrack(1)).resolves.toEqual({ releaseDate: null });
    await expect(client.getTrack(1)).resolves.toEqual({ releaseDate: null });
  });

  it('retries a track lookup once after the quota error', async () => {
    const { client, sleeps } = fakeDeezer([deezerErrorBody(4), trackBody()]);

    await expect(client.getTrack(1)).resolves.toEqual({ releaseDate: '2013-01-15' });
    expect(sleeps).toEqual([5000]);
  });
});

describe('createDeezerClient getMedia', () => {
  it('takes the album artist and type from the album call, not the track', async () => {
    const { client, urls } = fakeDeezer([mediaTrackBody(), albumBody()]);

    await expect(client.getMedia(128846783)).resolves.toEqual({
      previewUrl: 'https://preview.test/a.mp3',
      albumTitle: 'American IV',
      albumArtist: 'Johnny Cash',
      albumType: 'album',
      coverUrl: 'https://img.test/cover.jpg',
      artistImageUrl: 'https://img.test/artist.jpg',
    });
    expect(urls).toEqual([
      'https://api.deezer.com/track/128846783',
      'https://api.deezer.com/album/13619731',
    ]);
  });

  it('does not hand out empty or missing links as if they were playable', async () => {
    const body = mediaTrackBody('');
    const bare = { ...body, album: { ...body.album, cover_big: '' }, artist: {} };
    const { client } = fakeDeezer([bare, albumBody()]);

    await expect(client.getMedia(1)).resolves.toMatchObject({
      previewUrl: null,
      coverUrl: null,
      artistImageUrl: null,
    });
  });

  it('fails without naming the id when the album call errors', async () => {
    const { client } = fakeDeezer([mediaTrackBody(), deezerErrorBody(800)]);

    await expect(client.getMedia(128846783)).rejects.toThrow(/^deezer media lookup failed$/);
  });
});
