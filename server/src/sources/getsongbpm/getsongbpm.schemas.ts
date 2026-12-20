import { z } from 'zod';

// The docs say integer, the example sends "220": accept both, anything else is no tempo.
const tempoSchema = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((value) => {
    const bpm = Number(value);

    return value !== '' && Number.isFinite(bpm) && bpm > 0 ? bpm : null;
  });

const songSchema = z.object({
  id: z.string(),
  title: z.string(),
  tempo: tempoSchema,
  key_of: z.string().nullish(),
  artist: z.object({ name: z.string() }),
});

// A list on success; the no-result reply is an object, so anything else means "none".
export const gsbSearchResponseSchema = z.object({
  search: z.union([z.array(songSchema), z.unknown().transform(() => [])]),
});
