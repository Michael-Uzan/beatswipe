import type { z } from 'zod';

import type { PLAYLIST_SOURCE } from '../consts/source.consts';
import type {
  importPlaylistRequestSchema,
  importPlaylistResponseSchema,
} from '../schemas/playlist.schemas';

export type PlaylistSource = (typeof PLAYLIST_SOURCE)[keyof typeof PLAYLIST_SOURCE];

export type ImportPlaylistRequest = z.infer<typeof importPlaylistRequestSchema>;

export type ImportPlaylistResponse = z.infer<typeof importPlaylistResponseSchema>;

export type ImportedVideo = ImportPlaylistResponse['videos'][number];
