import type { ImportedVideo } from '@beatswipe/shared';

import type { DeezerError } from '../sources/deezer/DeezerError';
import type { DeezerClient, DeezerTrack } from './deezer.types';
import type { PlaylistStore, TrackStore } from './store.types';
import type { YoutubeClient } from './youtube.types';

export interface ImportDeps {
  youtube: YoutubeClient;
  deezer: DeezerClient;
  playlists: PlaylistStore;
  tracks: TrackStore;
  now: () => Date;
  onLookupError: (error: DeezerError) => void;
}

export type MatchLookup = Pick<ImportDeps, 'deezer' | 'onLookupError'>;

export type ParsedVideo = Omit<ImportedVideo, 'match'>;

export interface MatchedVideos {
  videos: ImportedVideo[];
  tracks: DeezerTrack[];
}
