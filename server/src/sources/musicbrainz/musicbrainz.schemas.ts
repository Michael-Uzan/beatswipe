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
          .object({
            id: z.string().optional(),
            title: z.string(),
            relations: z.array(workRelationSchema).default([]),
          })
          .nullish(),
      }),
    )
    .default([]),
});

export const mbReleasesResponseSchema = z.object({
  'release-count': z.number().int(),
  releases: z.array(
    z.object({
      date: z.string().nullish(),
      'artist-credit': z
        .array(z.object({ name: z.string(), artist: z.object({ name: z.string() }) }))
        .default([]),
      'release-group': z
        .object({
          title: z.string(),
          'primary-type': z.string().nullish(),
          'secondary-types': z.array(z.string()).nullish(),
        })
        .nullish(),
    }),
  ),
});

export const mbWorkSchema = z.object({
  relations: z.array(z.object({ type: z.string(), attributes: z.array(z.string()).default([]) })),
});
