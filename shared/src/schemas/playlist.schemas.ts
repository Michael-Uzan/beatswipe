import { z } from 'zod';

import { MATCH_STATUS, MATCH_VIA } from '../consts/match.consts';
import { PARSE_RULE } from '../consts/parseRule.consts';
import { PLAYLIST_SOURCE } from '../consts/source.consts';

export const importPlaylistRequestSchema = z
  .object({ url: z.string().trim().min(1).max(500) })
  .strict();

const matchedTrackSchema = z
  .object({
    isrc: z.string().min(1),
    deezerId: z.number().int(),
    artist: z.string(),
    title: z.string(),
    durationSec: z.number().int().min(0),
  })
  .strict();

const STATUSES_WITH_TRACK: readonly string[] = [MATCH_STATUS.matched, MATCH_STATUS.duplicate];

const videoMatchSchema = z
  .object({
    status: z.enum(Object.values(MATCH_STATUS)),
    via: z.enum(Object.values(MATCH_VIA)).nullable(),
    score: z.number().min(0).max(1).nullable(),
    track: matchedTrackSchema.nullable(),
  })
  .strict()
  .refine((match) => (match.track !== null) === STATUSES_WITH_TRACK.includes(match.status), {
    error: 'track is set only for matched and duplicate videos',
    path: ['track'],
  });

export const importedVideoSchema = z
  .object({
    position: z.number().int().min(1),
    videoId: z.string().min(1),
    rawTitle: z.string(),
    channelTitle: z.string(),
    durationSec: z.number().int().min(0),
    // Playlists stored before view counts have none.
    viewCount: z.number().int().min(0).nullable().default(null),
    artist: z.string().min(1),
    title: z.string().min(1),
    releaseYear: z.number().int().nullable(),
    rule: z.enum(Object.values(PARSE_RULE)),
    match: videoMatchSchema,
  })
  .strict();

const count = z.number().int().min(0);

export const importSummarySchema = z
  .object({
    videos: count,
    matched: count,
    unmatched: count,
    duplicates: count,
    lookupFailed: count,
  })
  .strict();

export const importPlaylistResponseSchema = z
  .object({
    playlistId: z.string().min(1),
    source: z.enum(Object.values(PLAYLIST_SOURCE)),
    sourceId: z.string().min(1),
    videos: z.array(importedVideoSchema),
    unavailable: z.array(z.string()),
    summary: importSummarySchema,
  })
  .strict();

export const manualMatchRequestSchema = z
  .object({
    videoId: z.string().trim().min(1).max(20),
    artist: z.string().trim().min(1).max(200),
    title: z.string().trim().min(1).max(200),
  })
  .strict();

export const manualMatchResponseSchema = z
  .object({ video: importedVideoSchema, summary: importSummarySchema })
  .strict();
