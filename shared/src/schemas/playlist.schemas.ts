import { z } from 'zod';

import { PARSE_RULE } from '../consts/parseRule.consts';
import { PLAYLIST_SOURCE } from '../consts/source.consts';

export const importPlaylistRequestSchema = z
  .object({ url: z.string().trim().min(1).max(500) })
  .strict();

const importedVideoSchema = z
  .object({
    position: z.number().int().min(1),
    videoId: z.string().min(1),
    rawTitle: z.string(),
    channelTitle: z.string(),
    durationSec: z.number().int().min(0),
    artist: z.string().min(1),
    title: z.string().min(1),
    releaseYear: z.number().int().nullable(),
    rule: z.enum(Object.values(PARSE_RULE)),
  })
  .strict();

export const importPlaylistResponseSchema = z
  .object({
    source: z.enum(Object.values(PLAYLIST_SOURCE)),
    sourceId: z.string().min(1),
    videos: z.array(importedVideoSchema),
    unavailable: z.array(z.string()),
  })
  .strict();
