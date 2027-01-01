import { SOURCE_STATUS } from '../consts/enrich.consts';
import { FakeGuessSongStore } from '../db/FakeGuessSongStore';
import { FakeDeezerClient, fakeDeezerMedia } from '../sources/deezer/FakeDeezerClient';
import { FakeMusicbrainzClient } from '../sources/musicbrainz/FakeMusicbrainzClient';
import type { DeezerMedia } from '../types/deezer.types';
import type { DecodedAudio, GuessDeps } from '../types/guess.types';
import type { TrackRecord } from '../types/store.types';

const RATE = 1000;
const AT = new Date('2026-12-31T10:00:00Z');

export const FAKE_PREVIEW_PATH = 'dzcdn.net/api/1/1/secret-preview.mp3';

type Outage = 'error' | 'hang';

// Each MusicBrainz question can fail or hang on its own.
class FlakyMusicbrainzClient extends FakeMusicbrainzClient {
  down: { firstAlbum?: Outage; coverCount?: Outage } = {};

  override firstAlbum(recordingId: string, artist: string): Promise<string | null> {
    const answer = super.firstAlbum(recordingId, artist);

    return this.down.firstAlbum ? outage(this.down.firstAlbum) : answer;
  }

  override coverCount(recordingId: string): Promise<number | null> {
    const answer = super.coverCount(recordingId);

    return this.down.coverCount ? outage(this.down.coverCount) : answer;
  }
}

function outage(kind: Outage): Promise<never> {
  if (kind === 'hang') {
    return new Promise<never>(() => undefined);
  }

  return Promise.reject(new Error('musicbrainz down'));
}

export function fakeGuessTrack(overrides: Partial<TrackRecord> = {}): TrackRecord {
  const base: TrackRecord = {
    isrc: 'USIR10211559',
    deezerId: 1109731,
    title: 'Lose Yourself',
    titleShort: 'Lose Yourself',
    artist: 'Eminem',
    album: 'Curtain Call: The Hits',
    durationSec: 326,
    rank: 900000,
    matchedAt: AT,
    releaseYear: { year: 2002, trusted: true },
    enrichment: {
      musicbrainz: {
        status: SOURCE_STATUS.found,
        at: AT,
        data: {
          recordingId: 'rec-1',
          firstReleaseDate: '2002-10-28',
          writers: [],
          producers: [],
          isCover: false,
          basedOn: [],
        },
      },
      deezerRelease: {
        status: SOURCE_STATUS.found,
        at: AT,
        data: { releaseDate: '2002-10-28' },
      },
    },
  };

  return { ...base, ...overrides };
}

export function fakeGuessMedia(overrides: Partial<DeezerMedia> = {}): DeezerMedia {
  return fakeDeezerMedia({
    previewUrl: `https://cdnt-preview.${FAKE_PREVIEW_PATH}?hdnea=signed`,
    albumTitle: '8 Mile',
    albumArtist: 'Eminem',
    ...overrides,
  });
}

// 30 seconds, loud enough everywhere for two clips.
function loudAudio(): DecodedAudio {
  const samples = new Float32Array(30 * RATE).fill(0.5);

  return { samples, sampleRate: RATE };
}

export function fakeGuessDeps(media: DeezerMedia | Error = fakeGuessMedia()) {
  const songs = new FakeGuessSongStore();
  const deezer = new FakeDeezerClient({}, {}, { [fakeGuessTrack().deezerId]: media });
  const ref = { id: 'rec-1', title: 'Lose Yourself', lengthMs: null, firstReleaseDate: null };
  const musicbrainz = new FlakyMusicbrainzClient({
    [fakeGuessTrack().isrc]: { refs: [ref], firstAlbum: 'The Eminem Show', coverCount: 12 },
  });
  const downloads: string[] = [];
  const errors: unknown[] = [];
  const deps: GuessDeps = {
    songs,
    deezer,
    musicbrainz,
    download: (url) => {
      downloads.push(url);

      return Promise.resolve(new Uint8Array([1, 2, 3]));
    },
    decode: () => Promise.resolve(loudAudio()),
    now: () => AT,
    onError: (error) => {
      errors.push(error);
    },
  };

  return { deps, songs, deezer, musicbrainz, downloads, errors };
}
