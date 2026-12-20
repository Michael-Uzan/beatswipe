import type { EnrichSource, SourceOutcome } from '@beatswipe/shared';

// One enriched quiz track; no lyrics text, only whether a chorus quote came out.
export interface EnrichEvalTrack {
  isrc: string;
  artist: string;
  title: string;
  sources: Record<EnrichSource, SourceOutcome>;
  trustedYear: boolean;
  wikiPage: string | null;
  hasLyrics: boolean;
  chorusFound: boolean;
}

// isrc → the right article title, or null when no song article exists.
export type WikiLabels = Record<string, string | null>;

export interface SourceRates {
  found: number;
  notFound: number;
  failed: number;
}

export interface WikiScore {
  labelled: number;
  correct: number;
  wrong: number;
  missed: number;
  precision: number;
}

export interface EnrichCoverage {
  tracks: number;
  bySource: Record<EnrichSource, SourceRates>;
  trustedYearRate: number;
  chorusFoundRate: number;
  wiki: WikiScore;
}
