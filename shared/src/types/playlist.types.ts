import type { z } from 'zod';

import type { PLAYLIST_SOURCE } from '../consts/source.consts';
import type {
  importedVideoSchema,
  importPlaylistRequestSchema,
  importPlaylistResponseSchema,
  importSummarySchema,
  manualMatchRequestSchema,
  manualMatchResponseSchema,
} from '../schemas/playlist.schemas';

export type PlaylistSource = (typeof PLAYLIST_SOURCE)[keyof typeof PLAYLIST_SOURCE];

export type ImportPlaylistRequest = z.infer<typeof importPlaylistRequestSchema>;

export type ImportPlaylistResponse = z.infer<typeof importPlaylistResponseSchema>;

export type ImportedVideo = z.infer<typeof importedVideoSchema>;

export type VideoMatch = ImportedVideo['match'];

export type MatchedTrack = NonNullable<VideoMatch['track']>;

export type ImportSummary = z.infer<typeof importSummarySchema>;

export type ManualMatchRequest = z.infer<typeof manualMatchRequestSchema>;

export type ManualMatchResponse = z.infer<typeof manualMatchResponseSchema>;
