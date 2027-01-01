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
      // Absent when the owner hides the count.
      statistics: z.object({ viewCount: z.string().optional() }).optional(),
    }),
  ),
});

export const youtubeErrorBodySchema = z.object({
  error: z.object({ errors: z.array(z.object({ reason: z.string() })).default([]) }),
});

// The cached shape of getPlaylistVideos (what withYoutubeCache stores).
export const playlistVideosSchema = z.object({
  videos: z.array(
    z.object({
      position: z.number().int().min(1),
      videoId: z.string().min(1),
      title: z.string(),
      channelTitle: z.string(),
      description: z.string(),
      durationSec: z.number().int().min(0),
      viewCount: z.number().int().min(0).nullable().default(null),
    }),
  ),
  unavailableIds: z.array(z.string()),
});
