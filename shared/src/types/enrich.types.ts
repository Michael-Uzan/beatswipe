import type { z } from 'zod';

import type { ENRICH_SOURCE, SOURCE_OUTCOME } from '../consts/enrich.consts';
import type { enrichPlaylistResponseSchema } from '../schemas/enrich.schemas';

export type EnrichSource = (typeof ENRICH_SOURCE)[keyof typeof ENRICH_SOURCE];

export interface ReleaseYear {
  year: number | null;
  trusted: boolean;
}

export type SourceOutcome = (typeof SOURCE_OUTCOME)[keyof typeof SOURCE_OUTCOME];

export type EnrichPlaylistResponse = z.infer<typeof enrichPlaylistResponseSchema>;

export type EnrichedTrackSummary = EnrichPlaylistResponse['tracks'][number];
