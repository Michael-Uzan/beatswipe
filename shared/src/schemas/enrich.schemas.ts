import { z } from 'zod';

import { ENRICH_SOURCE, SOURCE_OUTCOME } from '../consts/enrich.consts';

const outcome = z.enum(Object.values(SOURCE_OUTCOME));

const sourcesSchema = z
  .object(
    Object.fromEntries(Object.values(ENRICH_SOURCE).map((source) => [source, outcome])) as Record<
      (typeof ENRICH_SOURCE)[keyof typeof ENRICH_SOURCE],
      typeof outcome
    >,
  )
  .strict();

export const releaseYearSchema = z
  .object({ year: z.number().int().nullable(), trusted: z.boolean() })
  .strict();

export const enrichPlaylistResponseSchema = z
  .object({
    playlistId: z.string(),
    tracks: z.array(
      z
        .object({
          trackNumber: z.number().int().min(1),
          isrc: z.string().min(1),
          artist: z.string(),
          title: z.string(),
          sources: sourcesSchema,
          releaseYear: releaseYearSchema,
        })
        .strict(),
    ),
  })
  .strict();
