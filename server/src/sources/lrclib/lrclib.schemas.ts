import { z } from 'zod';

// Not strict; synced lyrics and other fields are ignored.
export const lrclibTrackSchema = z.object({
  id: z.number().int(),
  duration: z.number(),
  instrumental: z.boolean(),
  plainLyrics: z.string().nullish(),
});

export const lrclibSearchSchema = z.array(lrclibTrackSchema);
