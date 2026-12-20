import { describe, expect, it } from 'vitest';

import { countingThrottle, fakeHttp, ok, type FakeReply } from '../http/fakeHttp';
import { createMusicbrainzClient } from './createMusicbrainzClient';
import { busyBody, daftIsrcBody, daftRecordingBody, notFoundBody } from './musicbrainz.fixtures';
import { MusicbrainzError } from './MusicbrainzError';

function setup(replies: Array<FakeReply | Error>) {
  const fake = fakeHttp(replies);
  const { throttle, counter } = countingThrottle();
  const client = createMusicbrainzClient({ http: fake.http, throttle });

  return { client, counter, ...fake };
}

describe('createMusicbrainzClient', () => {
  it('maps an isrc lookup to recording refs', async () => {
    const { client, urls } = setup([ok(daftIsrcBody)]);

    await expect(client.lookupIsrc('GBDUW0000059')).resolves.toEqual([
      {
        id: 'f1a6a40f-78f5-4918-968d-f64363bae94c',
        title: 'Harder, Better, Faster, Stronger',
        lengthMs: 224293,
        firstReleaseDate: '2001-02-26',
      },
    ]);
    expect(urls).toEqual(['https://musicbrainz.org/ws/2/isrc/GBDUW0000059?fmt=json']);
  });

  it('an unknown isrc is an empty list, not an error', async () => {
    const { client } = setup([{ status: 404, body: notFoundBody }]);

    await expect(client.lookupIsrc('ZZZZ00000000')).resolves.toEqual([]);
  });

  // MusicBrainz's global 503s come in bursts: short retries land in the same busy window.
  it('backs off longer each time on 503 busy before failing with MusicbrainzError', async () => {
    const busy = { status: 503, body: busyBody };
    const { client, urls, sleeps } = setup([busy, busy, busy, busy]);

    await expect(client.lookupIsrc('GBDUW0000059')).rejects.toBeInstanceOf(MusicbrainzError);
    expect(urls).toHaveLength(4);
    expect(sleeps).toEqual([2000, 6000, 15000]);
  });

  it('recovers when the busy 503 lifts on a retry', async () => {
    const busy = { status: 503, body: busyBody };
    const { client } = setup([busy, ok(daftIsrcBody)]);

    await expect(client.lookupIsrc('GBDUW0000059')).resolves.toHaveLength(1);
  });

  it('asks for work and artist relations when reading a recording', async () => {
    const { client, urls } = setup([ok(daftRecordingBody)]);
    const recording = await client.getRecording('f1a6a40f-78f5-4918-968d-f64363bae94c');

    expect(recording.relations).toHaveLength(5);
    expect(urls[0]).toBe(
      'https://musicbrainz.org/ws/2/recording/f1a6a40f-78f5-4918-968d-f64363bae94c' +
        '?inc=artist-rels+work-rels+work-level-rels+artist-credits&fmt=json',
    );
  });

  it('a missing recording fails instead of passing an empty one on', async () => {
    const { client } = setup([{ status: 404, body: notFoundBody }]);

    await expect(client.getRecording('gone')).rejects.toBeInstanceOf(MusicbrainzError);
  });

  it('fails on a malformed body', async () => {
    const { client } = setup([ok({ nope: true })]);

    await expect(client.lookupIsrc('GBDUW0000059')).rejects.toBeInstanceOf(MusicbrainzError);
  });

  it('sends the app user agent', async () => {
    const { client, headers } = setup([ok(daftIsrcBody)]);
    await client.lookupIsrc('GBDUW0000059');

    expect(headers[0]).toEqual({
      'user-agent': 'BeatSwipe/0.1 (+https://github.com/Michael-Uzan/beatswipe)',
    });
  });

  it('spaces every call through the throttle', async () => {
    const { client, counter } = setup([ok(daftIsrcBody), ok(daftRecordingBody)]);
    await client.lookupIsrc('GBDUW0000059');
    await client.getRecording('f1a6a40f-78f5-4918-968d-f64363bae94c');

    expect(counter.count).toBe(2);
  });

  it('error message has no isrc in it', async () => {
    const { client } = setup([ok({ nope: true })]);
    const error: unknown = await client
      .lookupIsrc('GBDUW0000059')
      .catch((caught: unknown) => caught);

    expect(String(error)).not.toContain('GBDUW0000059');
  });
});
