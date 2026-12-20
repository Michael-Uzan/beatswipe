import { z } from 'zod';

// Not strict: MusicBrainz returns many fields we ignore.
export const mbIsrcResponseSchema = z.object({
  recordings: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      length: z.number().nullish(),
      'first-release-date': z.string().nullish(),
    }),
  ),
});

const relationBase = {
  type: z.string(),
  direction: z.string().nullish(),
  attributes: z.array(z.string()).default([]),
  artist: z.object({ name: z.string() }).nullish(),
};

const workRelationSchema = z.object({
  ...relationBase,
  work: z.object({ title: z.string() }).nullish(),
});

export const mbRecordingSchema = z.object({
  id: z.string(),
  title: z.string(),
  relations: z
    .array(
      z.object({
        ...relationBase,
        work: z
          .object({ title: z.string(), relations: z.array(workRelationSchema).default([]) })
          .nullish(),
      }),
    )
    .default([]),
});
