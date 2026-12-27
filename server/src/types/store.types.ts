import type { ImportedVideo, PlaylistSource, ReleaseYear, VideoMatch } from '@beatswipe/shared';

import type { EnrichmentPatch, TrackEnrichment } from './enrich.types';
import type { QuizStore } from './quiz.types';

export interface TrackRecord {
  isrc: string;
  deezerId: number;
  title: string;
  titleShort: string;
  artist: string;
  album: string;
  durationSec: number;
  rank: number;
  matchedAt: Date;
  enrichment?: TrackEnrichment;
  releaseYear?: ReleaseYear;
}

export interface StoredPlaylist {
  id: string;
  source: PlaylistSource;
  sourceId: string;
  importedAt: Date;
  videos: ImportedVideo[];
  unavailable: string[];
}

export type NewPlaylist = Omit<StoredPlaylist, 'id'>;

export interface PlaylistStore {
  findById: (id: string) => Promise<StoredPlaylist | null>;
  findBySource: (source: PlaylistSource, sourceId: string) => Promise<StoredPlaylist | null>;
  upsert: (playlist: NewPlaylist) => Promise<StoredPlaylist>;
  setVideoMatch: (id: string, videoId: string, match: VideoMatch) => Promise<StoredPlaylist | null>;
}

export interface TrackStore {
  upsertMany: (tracks: TrackRecord[]) => Promise<void>;
  findMany: (isrcs: string[]) => Promise<TrackRecord[]>;
  saveEnrichment: (isrc: string, patch: EnrichmentPatch) => Promise<void>;
}

export interface MongoStores {
  playlists: PlaylistStore;
  tracks: TrackStore;
  quizzes: QuizStore;
}
