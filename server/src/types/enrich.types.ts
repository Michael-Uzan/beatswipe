import type { EnrichSource, ReleaseYear, SourceOutcome } from '@beatswipe/shared';

import type { KEY_MODE, SOURCE_STATUS } from '../consts/enrich.consts';
import type { PITCH_CLASSES } from '../consts/musicKey.consts';
import type { DeezerClient } from './deezer.types';
import type { GetsongbpmClient } from './getsongbpm.types';
import type { LrclibClient } from './lrclib.types';
import type { MusicbrainzClient } from './musicbrainz.types';
import type { PlaylistStore, TrackStore } from './store.types';
import type { WikipediaClient } from './wikipedia.types';

export type SourceResult<T> =
  | { status: typeof SOURCE_STATUS.found; at: Date; data: T }
  | { status: typeof SOURCE_STATUS.notFound; at: Date };

export interface MbData {
  recordingId: string;
  firstReleaseDate: string | null;
  writers: string[];
  producers: string[];
  isCover: boolean;
  basedOn: string[];
}

export interface DeezerReleaseData {
  releaseDate: string;
}

export type KeyMode = (typeof KEY_MODE)[keyof typeof KEY_MODE];

export type PitchClass = (typeof PITCH_CLASSES)[number];

export interface MusicalKey {
  tonic: string;
  mode: KeyMode;
}

export interface TempoData {
  bpm: number;
  key: MusicalKey | null;
}

export interface WikiData {
  pageTitle: string;
  url: string;
  extract: string;
}

export interface LyricsData {
  lrclibId: number;
  instrumental: boolean;
  chorusQuote: string | null;
}

export interface TrackEnrichment {
  musicbrainz?: SourceResult<MbData>;
  deezerRelease?: SourceResult<DeezerReleaseData>;
  tempo?: SourceResult<TempoData>;
  wikipedia?: SourceResult<WikiData>;
  lyrics?: SourceResult<LyricsData>;
}

export type EnrichmentPatch =
  | { [S in EnrichSource]: { source: S; result: NonNullable<TrackEnrichment[S]> } }[EnrichSource]
  | { releaseYear: ReleaseYear };

export interface LyricsCache {
  save: (isrc: string, lyrics: string) => Promise<void>;
  load: (isrc: string) => Promise<string | null>;
}

export interface EnrichDeps {
  musicbrainz: MusicbrainzClient;
  deezer: DeezerClient;
  tempo: GetsongbpmClient | null;
  wikipedia: WikipediaClient;
  lrclib: LrclibClient;
  lyricsCache: LyricsCache;
  tracks: TrackStore;
  playlists: PlaylistStore;
  now: () => Date;
  // A failed source is retried on the next enrich; this only says why it failed.
  onSourceError: (source: EnrichSource, error: unknown) => void;
}

export interface EnrichResult {
  sources: Record<EnrichSource, SourceOutcome>;
  releaseYear: ReleaseYear;
}
