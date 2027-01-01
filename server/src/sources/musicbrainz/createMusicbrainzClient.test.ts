import { describe, expect, it } from 'vitest';

import { countingThrottle, fakeHttp, ok, type FakeReply } from '../http/fakeHttp';
import { createMusicbrainzClient } from './createMusicbrainzClient';
import {
  busyBody,
  daftIsrcBody,
  daftRecordingBody,
  linkedRecordingBody,
  notFoundBody,
  release,
  releasesBody,
  workBody,
} from './musicbrainz.fixtures';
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

describe('createMusicbrainzClient firstAlbum', () => {
  async function albumFrom(releases: ReturnType<typeof release>[]) {
    const { client } = setup([ok(releasesBody(releases))]);

    return client.firstAlbum('rec1', 'Johnny Cash');
  }

  it('picks the earliest dated album, not the first listed', async () => {
    const { client, urls } = setup([
      ok(
        releasesBody([
          release({ title: 'Later', date: '2003-01-01' }),
          release({ title: 'Undated' }),
          release({ title: 'Blank', date: '' }),
          release({ title: 'First', date: '2002' }),
        ]),
      ),
    ]);

    await expect(client.firstAlbum('rec1', 'Johnny Cash')).resolves.toBe('First');
    expect(urls).toEqual([
      'https://musicbrainz.org/ws/2/release?recording=rec1&type=album&status=official' +
        '&inc=release-groups+artist-credits&limit=100&offset=0&fmt=json',
    ]);
  });

  it('never calls a single, a compilation or a tribute the first album', async () => {
    const releases = [
      release({ title: 'Single', date: '1990', type: 'Single' }),
      release({ title: 'Hits', date: '1991', secondary: ['Compilation'] }),
      release({ title: 'Tribute', date: '1992', artist: 'Various Artists' }),
    ];

    await expect(albumFrom(releases)).resolves.toBeNull();
  });

  it('matches the artist despite case and accents', async () => {
    const { client } = setup([ok(releasesBody([release({ date: '2002', artist: 'Beyoncé' })]))]);

    await expect(client.firstAlbum('rec1', 'BEYONCE')).resolves.toBe('American IV');
  });

  it('does not match every symbol-only artist name to each other', async () => {
    const { client } = setup([ok(releasesBody([release({ date: '2002', artist: '???' })]))]);

    await expect(client.firstAlbum('rec1', '!!!')).resolves.toBeNull();
  });

  it('finds the earliest album when it is only on page 2', async () => {
    const { client, urls } = setup([
      ok(releasesBody([release({ title: 'Reissue', date: '2005' })], 101)),
      ok(releasesBody([release({ title: 'Original', date: '1994' })], 101)),
    ]);

    await expect(client.firstAlbum('rec1', 'Johnny Cash')).resolves.toBe('Original');
    expect(urls).toHaveLength(2);
    expect(urls[1]).toContain('&offset=100&');
  });

  it('does not ask for an empty second page at exactly 100 releases', async () => {
    const { client, urls } = setup([ok(releasesBody([release({ date: '2002' })], 100))]);

    await expect(client.firstAlbum('rec1', 'Johnny Cash')).resolves.toBe('American IV');
    expect(urls).toHaveLength(1);
  });

  it('reads all three pages at 300 releases, each through the throttle', async () => {
    const page = ok(releasesBody([release({ date: '2002' })], 300));
    const { client, urls, counter } = setup([page, page, page]);

    await expect(client.firstAlbum('rec1', 'Johnny Cash')).resolves.toBe('American IV');
    expect(urls).toHaveLength(3);
    expect(urls[2]).toContain('&offset=200&');
    expect(counter.count).toBe(3);
  });

  it('gives up after one request when there are too many releases to read', async () => {
    const { client, urls } = setup([ok(releasesBody([release({ date: '2002' })], 301))]);

    await expect(client.firstAlbum('rec1', 'Johnny Cash')).resolves.toBeNull();
    expect(urls).toHaveLength(1);
  });

  it('fails instead of guessing from page 1 when page 2 fails', async () => {
    const { client } = setup([
      ok(releasesBody([release({ date: '2002' })], 101)),
      { status: 404, body: notFoundBody },
    ]);

    await expect(client.firstAlbum('rec1', 'Johnny Cash')).rejects.toBeInstanceOf(MusicbrainzError);
  });

  it('fails on a malformed body instead of reporting no album', async () => {
    const { client } = setup([ok({ releases: [] })]);

    await expect(client.firstAlbum('rec1', 'x')).rejects.toBeInstanceOf(MusicbrainzError);
  });
});

describe('createMusicbrainzClient coverCount', () => {
  it('counts only covers of the first performed work', async () => {
    const { client, urls, counter } = setup([
      ok(linkedRecordingBody([{ id: 'other', type: 'medley' }, { id: 'work1' }, { id: 'work2' }])),
      ok(
        workBody([
          { attributes: ['cover'] },
          { attributes: ['live', 'cover'] },
          { attributes: ['live'] },
          {},
          { type: 'arrangement', attributes: ['cover'] },
        ]),
      ),
    ]);

    await expect(client.coverCount('rec1')).resolves.toBe(2);
    expect(urls[1]).toBe('https://musicbrainz.org/ws/2/work/work1?inc=recording-rels&fmt=json');
    expect(counter.count).toBe(2);
  });

  it('a work nobody covered is 0, not unknown', async () => {
    const { client } = setup([ok(linkedRecordingBody([{ id: 'work1' }])), ok(workBody([{}]))]);

    await expect(client.coverCount('rec1')).resolves.toBe(0);
  });

  it('is unknown, not 0, without a linked work', async () => {
    const { client, urls } = setup([ok(linkedRecordingBody([]))]);

    await expect(client.coverCount('rec1')).resolves.toBeNull();
    expect(urls).toHaveLength(1);
  });

  it('fails on a work body without relations instead of reporting 0', async () => {
    const { client } = setup([
      ok(linkedRecordingBody([{ id: 'work1' }])),
      ok({ id: 'work1', title: 'Hurt' }),
    ]);

    await expect(client.coverCount('rec1')).rejects.toBeInstanceOf(MusicbrainzError);
  });
});
