import { describe, expect, it } from 'vitest';

import { countingThrottle, type FakeReply, fakeHttp, ok } from '../http/fakeHttp';
import { createLrclibClient } from './createLrclibClient';
import { INVENTED_VERSE, lrclibNotFoundBody, lrclibTrack } from './lrclib.fixtures';
import { LrclibError } from './LrclibError';

const wanted = {
  artist: 'The Inventions',
  title: 'Paper Boats',
  album: 'Made Up',
  durationSec: 214,
};
const notFound = { status: 404, body: lrclibNotFoundBody };

function setup(replies: Array<FakeReply | Error>) {
  const fake = fakeHttp(replies);
  const { throttle, counter } = countingThrottle();
  const client = createLrclibClient({ http: fake.http, throttle });

  return { client, counter, ...fake };
}

describe('createLrclibClient', () => {
  it('exact match by artist, title, album and duration', async () => {
    const { client, urls, headers } = setup([ok(lrclibTrack())]);
    const found = await client.find(wanted);
    const params = new URL(urls[0] ?? '').searchParams;

    expect(found).toMatchObject({ id: 16232, instrumental: false });
    expect(found?.plainLyrics).toContain(INVENTED_VERSE);
    expect(Object.fromEntries(params)).toEqual({
      artist_name: 'The Inventions',
      track_name: 'Paper Boats',
      album_name: 'Made Up',
      duration: '214',
    });
    expect(headers[0]).toEqual({
      'user-agent': 'BeatSwipe/0.1 (+https://github.com/Michael-Uzan/beatswipe)',
    });
  });

  it('falls back to search within 2 seconds', async () => {
    const far = lrclibTrack({ id: 1, duration: 250 });
    const near = lrclibTrack({ id: 2, duration: 216 });
    const { client, urls } = setup([notFound, ok([far, near])]);

    await expect(client.find(wanted)).resolves.toMatchObject({ id: 2 });
    expect(urls[1]).toContain('/api/search?');
  });

  it('nothing within 2 seconds is null', async () => {
    const { client } = setup([notFound, ok([lrclibTrack({ duration: 250 })])]);

    await expect(client.find(wanted)).resolves.toBeNull();
  });

  it('instrumental track has no lyrics', async () => {
    const { client } = setup([ok(lrclibTrack({ instrumental: true, plainLyrics: null }))]);

    await expect(client.find(wanted)).resolves.toEqual({
      id: 16232,
      instrumental: true,
      plainLyrics: null,
    });
  });

  it('reads lyrics back by id', async () => {
    const { client, urls } = setup([ok(lrclibTrack()), notFound]);

    await expect(client.getById(16232)).resolves.toMatchObject({ id: 16232 });
    await expect(client.getById(9)).resolves.toBeNull();
    expect(urls[0]).toBe('https://lrclib.net/api/get/16232');
  });

  it('error message has no lyrics in it', async () => {
    const { client } = setup([ok({ id: 'bad', plainLyrics: INVENTED_VERSE })]);
    const error: unknown = await client.find(wanted).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(LrclibError);
    expect(String(error)).not.toContain('Paper boats');
  });

  it('spaces calls through the throttle', async () => {
    const { client, counter } = setup([notFound, ok([])]);
    await client.find(wanted);

    expect(counter.count).toBe(2);
  });
});
