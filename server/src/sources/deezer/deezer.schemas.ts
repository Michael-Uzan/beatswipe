import { z } from 'zod';

// Not strict: Deezer adds fields over time.
export const deezerSearchResponseSchema = z.object({
  data: z.array(
    z.object({
      id: z.number().int(),
      title: z.string(),
      title_short: z.string(),
      duration: z.number().int().min(0),
      rank: z.number().int(),
      isrc: z.string().optional(),
      readable: z.boolean().optional(),
      artist: z.object({ name: z.string() }),
      album: z.object({ title: z.string() }),
    }),
  ),
});

// Not strict either; only the date is read.
export const deezerTrackResponseSchema = z.object({
  id: z.number().int(),
  release_date: z.string().optional(),
});

export const deezerMediaTrackSchema = z.object({
  preview: z.string().nullish(),
  album: z.object({ id: z.number().int(), title: z.string(), cover_big: z.string().nullish() }),
  artist: z.object({ picture_big: z.string().nullish() }),
});

export const deezerAlbumSchema = z.object({
  record_type: z.string(),
  artist: z.object({ name: z.string() }),
});

export const deezerErrorBodySchema = z.object({ error: z.object({ code: z.number() }) });

// The cached shape of a search result (what withDeezerCache stores).
export const deezerTracksSchema = z.array(
  z.object({
    deezerId: z.number().int(),
    title: z.string(),
    titleShort: z.string(),
    artist: z.string(),
    album: z.string(),
    durationSec: z.number().int().min(0),
    isrc: z.string().min(1),
    rank: z.number().int(),
  }),
);
