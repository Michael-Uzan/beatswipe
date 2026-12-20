import { z } from 'zod';

// No `query` key at all means no results.
export const wikiSearchResponseSchema = z.object({
  query: z
    .object({
      pages: z.array(
        z.object({
          index: z.number().int(),
          title: z.string(),
          fullurl: z.string(),
          extract: z.string().default(''),
          pageprops: z.object({ disambiguation: z.string().optional() }).optional(),
        }),
      ),
    })
    .optional(),
});

// The cached shape (what withWikipediaCache stores).
export const wikiPagesSchema = z.array(
  z.object({
    index: z.number().int(),
    title: z.string(),
    url: z.string(),
    extract: z.string(),
    isDisambiguation: z.boolean(),
  }),
);
