import { z } from 'zod';

// Not strict: YouTube adds fields over time.
export const playlistItemsResponseSchema = z.object({
  items: z.array(z.object({ contentDetails: z.object({ videoId: z.string().min(1) }) })),
});

export const videosResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().min(1),
      snippet: z.object({
        title: z.string(),
        channelTitle: z.string(),
        description: z.string().default(''),
      }),
      contentDetails: z.object({ duration: z.string() }),
    }),
  ),
});

export const youtubeErrorBodySchema = z.object({
  error: z.object({ errors: z.array(z.object({ reason: z.string() })).default([]) }),
});
