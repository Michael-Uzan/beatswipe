import type { CARD_FORMAT, SongReveal } from '@beatswipe/shared';

import type { DeezerClient } from './deezer.types';
import type { MusicbrainzClient } from './musicbrainz.types';
import type { TrackRecord } from './store.types';
import type { PlayHistory, QuizTrack, StoredCard } from './templates.types';

export type SongFacts = Omit<SongReveal, 'solvedOnTry'>;

export interface GuessAnswer {
  format: typeof CARD_FORMAT.guess;
  isrc: string;
  title: string;
  accepted: string[];
  otherTitles: string[];
}

// Mono.
export interface DecodedAudio {
  samples: Float32Array;
  sampleRate: number;
}

export interface Clip {
  startSec: number;
  wav: Uint8Array;
}

export interface GuessSongRecord {
  isrc: string;
  version: number;
  clips: Clip[];
  album: string | null;
  albumPending: boolean; // true = MusicBrainz still owes the first album
  imageUrl: string | null;
  coverCount: number | null;
  factsDone: boolean; // false = MusicBrainz failed, ask again next time
  savedAt: Date;
}

export type MusicbrainzFacts = Pick<
  GuessSongRecord,
  'album' | 'albumPending' | 'coverCount' | 'factsDone'
>;

export type AlbumDetails = Pick<GuessSongRecord, 'album' | 'albumPending' | 'imageUrl'>;

export interface GuessSongStore {
  find: (isrc: string) => Promise<GuessSongRecord | null>;
  save: (record: GuessSongRecord) => Promise<void>;
}

export interface GuessDeps {
  songs: GuessSongStore;
  deezer: DeezerClient;
  musicbrainz: MusicbrainzClient;
  download: (url: string) => Promise<Uint8Array>;
  decode: (bytes: Uint8Array) => Promise<DecodedAudio>;
  now: () => Date;
  onError: (error: unknown) => void;
}

export interface ImpactInput {
  wiki: { extract: string; url: string } | null;
  coverCount: number | null;
  viewCount: number | null;
}

export interface PreparedGuess {
  track: QuizTrack;
  stored: StoredCard;
}

export interface PrepareGuessesInput {
  // All quiz songs.
  tracks: QuizTrack[];
  records: TrackRecord[];
  // Playlist video views by ISRC.
  views: Map<string, number>;
  history: PlayHistory;
  seed: string;
}

// A song no other card may name, because the player still has to guess it.
export interface HiddenSong {
  number: number;
  title: string;
}

export interface GuessCardInput {
  track: QuizTrack;
  record: TrackRecord;
  song: GuessSongRecord;
  viewCount: number | null;
  allTracks: QuizTrack[];
}
