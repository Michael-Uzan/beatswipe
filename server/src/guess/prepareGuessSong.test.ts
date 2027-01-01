import { afterEach, describe, expect, it, vi } from 'vitest';

import { GUESS } from '../config/guess.config';
import { SOURCE_STATUS } from '../consts/enrich.consts';
import type { DeezerMedia } from '../types/deezer.types';
import type { GuessDeps, GuessSongRecord } from '../types/guess.types';
import type { TrackRecord } from '../types/store.types';
import { FAKE_PREVIEW_PATH, fakeGuessDeps, fakeGuessMedia, fakeGuessTrack } from './fakeGuessDeps';
import { prepareGuessSong } from './prepareGuessSong';

async function prepare(media: Partial<DeezerMedia> = {}, track: Partial<TrackRecord> = {}) {
  const fake = fakeGuessDeps(fakeGuessMedia(media));
  const song = await prepareGuessSong(fakeGuessTrack(track), fake.deps);

  return { ...fake, song };
}

describe('prepareGuessSong: clips and saving', () => {
  it('does not forget to save the two clips on first use', async () => {
    const { song, songs } = await prepare();

    expect(song?.clips).toHaveLength(2);
    expect(songs.records.get(fakeGuessTrack().isrc)).toEqual(song);
    expect(song).toMatchObject({ version: GUESS.recordVersion, factsDone: true, coverCount: 12 });
  });

  it('does not do the work twice for a saved song', async () => {
    const { deps, deezer, downloads, musicbrainz, song } = await prepare();
    const decode = vi.fn(deps.decode);
    const again = await prepareGuessSong(fakeGuessTrack(), { ...deps, decode });

    expect(again).toEqual(song);
    expect(deezer.mediaIds).toHaveLength(1);
    expect(downloads).toHaveLength(1);
    expect(decode).not.toHaveBeenCalled();
    expect(musicbrainz.calls).toHaveLength(1);
  });

  it('does not serve a record cut by an older version', async () => {
    const { deps, songs, downloads, song } = await prepare();
    await songs.save({ ...(song as GuessSongRecord), version: GUESS.recordVersion - 1, clips: [] });
    const again = await prepareGuessSong(fakeGuessTrack(), deps);

    expect(again?.clips).toHaveLength(2);
    expect(downloads).toHaveLength(2);
    expect(songs.records.get(fakeGuessTrack().isrc)?.version).toBe(GUESS.recordVersion);
  });

  it('does not store the preview link', async () => {
    const { songs, downloads } = await prepare();

    expect(downloads[0]).toContain(FAKE_PREVIEW_PATH);
    expect(JSON.stringify([...songs.records.values()])).not.toContain(FAKE_PREVIEW_PATH);
  });

  it.each<[string, Partial<GuessDeps>, Partial<DeezerMedia>]>([
    ['there is no preview', {}, { previewUrl: null }],
    ['the download fails', { download: () => Promise.reject(new Error('down')) }, {}],
    ['the decode fails', { decode: () => Promise.reject(new Error('bad mp3')) }, {}],
    [
      'the audio is silent',
      {
        decode: () => Promise.resolve({ samples: new Float32Array(30_000), sampleRate: 1000 }),
      },
      {},
    ],
  ])('does not save a song without clips when %s', async (_name, broken, media) => {
    const { deps, songs } = fakeGuessDeps(fakeGuessMedia(media));

    await expect(prepareGuessSong(fakeGuessTrack(), { ...deps, ...broken })).resolves.toBeNull();
    expect(songs.records.size).toBe(0);
  });

  it('does not throw when Deezer is down', async () => {
    const { deps, songs, errors } = fakeGuessDeps(new Error('deezer down'));

    await expect(prepareGuessSong(fakeGuessTrack(), deps)).resolves.toBeNull();
    expect(songs.records.size).toBe(0);
    expect(errors).toHaveLength(1);
  });

  it('does not lose the song when saving fails', async () => {
    const { deps, errors } = fakeGuessDeps();
    const save = () => Promise.reject(new Error('mongo down'));
    const song = await prepareGuessSong(fakeGuessTrack(), {
      ...deps,
      songs: { ...deps.songs, find: () => Promise.resolve(null), save },
    });

    expect(song?.clips).toHaveLength(2);
    expect(errors).toHaveLength(1);
  });

  it('does not give up when reading the saved song fails', async () => {
    const { deps, songs, errors } = fakeGuessDeps();
    const find = () => Promise.reject(new Error('mongo down'));
    const song = await prepareGuessSong(fakeGuessTrack(), {
      ...deps,
      songs: { find, save: (record) => songs.save(record) },
    });

    expect(song?.clips).toHaveLength(2);
    expect(songs.records.size).toBe(1);
    expect(errors).toHaveLength(1);
  });
});

describe('prepareGuessSong: album and picture', () => {
  it("does not ask MusicBrainz for the album when Deezer has the artist's own", async () => {
    const { song, musicbrainz } = await prepare({ albumArtist: 'EMINEM' });

    expect(song).toMatchObject({ album: '8 Mile', imageUrl: 'https://img.test/cover.jpg' });
    expect(musicbrainz.calls).toEqual(['coverCount:rec-1']);
  });

  it("does not show another artist's compilation or its cover", async () => {
    const { song } = await prepare({ albumArtist: 'Various Artists' });

    expect(song).toMatchObject({
      album: 'The Eminem Show',
      imageUrl: 'https://img.test/artist.jpg',
    });
  });

  it('does not call a single an album', async () => {
    const { song } = await prepare({ albumType: 'single' });

    expect(song).toMatchObject({
      album: 'The Eminem Show',
      imageUrl: 'https://img.test/cover.jpg',
    });
  });

  it("does not name the artist's own later hits collection as the album", async () => {
    const data = { releaseDate: '2005-12-06' };
    const deezerRelease = { status: SOURCE_STATUS.found, at: new Date(), data };
    const { enrichment } = fakeGuessTrack();
    const { song } = await prepare(
      { albumTitle: 'Curtain Call: The Hits' },
      { enrichment: { ...enrichment, deezerRelease } },
    );

    expect(song?.album).toBe('The Eminem Show');
  });

  it.each<[string, Partial<TrackRecord>]>([
    ['one year later', { releaseYear: { year: 2001, trusted: true } }],
    ['the song year is not trusted', { releaseYear: { year: 1990, trusted: false } }],
    ['the song year is unknown', { releaseYear: { year: null, trusted: true } }],
  ])('does not reject a Deezer album when %s', async (_name, track) => {
    const { song } = await prepare({}, track);

    expect(song?.album).toBe('8 Mile');
  });

  it('does not invent a picture or an album', async () => {
    const { song } = await prepare(
      { albumArtist: 'Various Artists', artistImageUrl: null },
      { enrichment: {} },
    );

    expect(song).toMatchObject({ album: null, imageUrl: null });
  });

  it('does not call MusicBrainz without a recording id', async () => {
    const { song, musicbrainz } = await prepare({}, { enrichment: {} });

    expect(musicbrainz.calls).toEqual([]);
    expect(song).toMatchObject({ coverCount: null, factsDone: true });
  });
});

describe('prepareGuessSong: MusicBrainz failures', () => {
  const single = () => fakeGuessDeps(fakeGuessMedia({ albumType: 'single' }));

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not stop asking after MusicBrainz was down', async () => {
    const { deps, musicbrainz, deezer, downloads, errors, songs } = single();
    musicbrainz.down = { firstAlbum: 'error', coverCount: 'error' };
    const first = await prepareGuessSong(fakeGuessTrack(), deps);

    expect(first).toMatchObject({ factsDone: false, album: null, coverCount: null });
    expect(first?.clips).toHaveLength(2);
    expect(errors).toHaveLength(2);

    musicbrainz.down = {};
    const second = await prepareGuessSong(fakeGuessTrack(), deps);

    expect(second).toMatchObject({ factsDone: true, album: 'The Eminem Show', coverCount: 12 });
    expect(songs.records.get(fakeGuessTrack().isrc)).toEqual(second);
    expect(deezer.mediaIds).toHaveLength(1);
    expect(downloads).toHaveLength(1);
  });

  it('does not lose the cover count when only the album lookup fails', async () => {
    const { deps, musicbrainz } = single();
    musicbrainz.down = { firstAlbum: 'error' };
    const first = await prepareGuessSong(fakeGuessTrack(), deps);
    musicbrainz.down = { firstAlbum: 'error', coverCount: 'error' };
    musicbrainz.calls.length = 0;
    const second = await prepareGuessSong(fakeGuessTrack(), deps);

    expect(first).toMatchObject({ album: null, coverCount: 12, factsDone: false });
    expect(second).toMatchObject({ album: null, coverCount: 12, factsDone: false });
    expect(musicbrainz.calls).toEqual(['firstAlbum:rec-1:Eminem']);
  });

  it('does not lose the album when only the cover count fails', async () => {
    const { deps, musicbrainz } = single();
    musicbrainz.down = { coverCount: 'error' };
    const first = await prepareGuessSong(fakeGuessTrack(), deps);
    musicbrainz.down = {};
    musicbrainz.calls.length = 0;
    const second = await prepareGuessSong(fakeGuessTrack(), deps);

    expect(first).toMatchObject({ album: 'The Eminem Show', coverCount: null, factsDone: false });
    expect(second).toMatchObject({ album: 'The Eminem Show', coverCount: 12, factsDone: true });
    expect(musicbrainz.calls).toEqual(['coverCount:rec-1']);
  });

  it('does not hang when MusicBrainz never answers', async () => {
    vi.useFakeTimers();
    const { deps, musicbrainz, errors } = single();
    musicbrainz.down = { coverCount: 'hang' };
    const pending = prepareGuessSong(fakeGuessTrack(), deps);
    await vi.advanceTimersByTimeAsync(GUESS.factsTimeoutMs);

    await expect(pending).resolves.toMatchObject({
      album: 'The Eminem Show',
      coverCount: null,
      factsDone: false,
    });
    expect(errors).toHaveLength(1);
  });
});
