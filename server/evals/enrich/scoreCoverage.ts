import { ENRICH_SOURCE, type EnrichSource, SOURCE_OUTCOME } from '@beatswipe/shared';

import type {
  EnrichCoverage,
  EnrichEvalTrack,
  SourceRates,
  WikiLabels,
  WikiScore,
} from './enrichEval.types';

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 1000;
}

function countWhere(tracks: EnrichEvalTrack[], test: (track: EnrichEvalTrack) => boolean): number {
  return tracks.filter(test).length;
}

function sourceRates(tracks: EnrichEvalTrack[], source: EnrichSource): SourceRates {
  const rate = (outcome: string) =>
    ratio(
      countWhere(tracks, (track) => track.sources[source] === outcome),
      tracks.length,
    );
  const rates = {
    found: rate(SOURCE_OUTCOME.found),
    notFound: rate(SOURCE_OUTCOME.notFound),
    failed: rate(SOURCE_OUTCOME.failed),
  };

  return rates;
}

// Precision = right picks / all picks; a miss (no pick where an article exists) is counted apart.
function scoreWiki(tracks: EnrichEvalTrack[], labels: WikiLabels): WikiScore {
  const labelled = tracks.filter((track) => track.isrc in labels);
  const expected = (track: EnrichEvalTrack) => labels[track.isrc] ?? null;
  const picked = labelled.filter((track) => track.wikiPage !== null);
  const correct = countWhere(labelled, (track) => track.wikiPage === expected(track));
  const rightPicks = countWhere(picked, (track) => track.wikiPage === expected(track));
  const missed = countWhere(
    labelled,
    (track) => track.wikiPage === null && expected(track) !== null,
  );
  const score = {
    labelled: labelled.length,
    correct,
    wrong: picked.length - rightPicks,
    missed,
    precision: ratio(rightPicks, picked.length),
  };

  return score;
}

export function scoreCoverage(tracks: EnrichEvalTrack[], labels: WikiLabels): EnrichCoverage {
  const sources = Object.values(ENRICH_SOURCE);
  const bySource = Object.fromEntries(
    sources.map((source) => [source, sourceRates(tracks, source)]),
  ) as Record<EnrichSource, SourceRates>;
  const withLyrics = tracks.filter((track) => track.hasLyrics);
  const trusted = countWhere(tracks, (track) => track.trustedYear);
  const chorus = countWhere(withLyrics, (track) => track.chorusFound);
  const trustedYearRate = ratio(trusted, tracks.length);
  const chorusFoundRate = ratio(chorus, withLyrics.length);
  const wiki = scoreWiki(tracks, labels);
  const coverage = { tracks: tracks.length, bySource, trustedYearRate, chorusFoundRate, wiki };

  return coverage;
}
