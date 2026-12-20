import type { ImportedVideo, PlaylistSource } from '@beatswipe/shared';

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
}

export interface TrackStore {
  upsertMany: (tracks: TrackRecord[]) => Promise<void>;
}

export interface MongoStores {
  playlists: PlaylistStore;
  tracks: TrackStore;
}
