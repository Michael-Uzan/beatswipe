import { ENRICH_SOURCE, SOURCE_OUTCOME, type SourceOutcome } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import type { EnrichEvalTrack } from './enrichEval.types';
import { scoreCoverage } from './scoreCoverage';

function track(isrc: string, overrides: Partial<EnrichEvalTrack> = {}): EnrichEvalTrack {
  const found: SourceOutcome = SOURCE_OUTCOME.found;

  return {
    isrc,
    artist: 'Artist',
    title: 'Song',
    sources: {
      [ENRICH_SOURCE.musicbrainz]: found,
      [ENRICH_SOURCE.deezerRelease]: found,
      [ENRICH_SOURCE.tempo]: found,
      [ENRICH_SOURCE.wikipedia]: found,
      [ENRICH_SOURCE.lyrics]: found,
    },
    trustedYear: true,
    wikiPage: null,
    hasLyrics: true,
    chorusFound: true,
    ...overrides,
  };
}

describe('scoreCoverage', () => {
  it('counts found, not found and failed per source', () => {
    const base = track('A').sources;
    const tracks = [
      track('A'),
      track('B', { sources: { ...base, musicbrainz: SOURCE_OUTCOME.notFound } }),
      track('C', { sources: { ...base, musicbrainz: SOURCE_OUTCOME.failed } }),
      track('D', { sources: { ...base, musicbrainz: SOURCE_OUTCOME.failed } }),
    ];
    const coverage = scoreCoverage(tracks, {});

    expect(coverage.tracks).toBe(4);
    expect(coverage.bySource.musicbrainz).toEqual({ found: 0.25, notFound: 0.25, failed: 0.5 });
    expect(coverage.bySource.lyrics).toEqual({ found: 1, notFound: 0, failed: 0 });
  });

  it('wiki precision counts a wrong article and a missed one separately', () => {
    const tracks = [
      track('RIGHT', { wikiPage: 'Song (song)' }),
      track('WRONG', { wikiPage: 'Song (album)' }),
      track('MISSED', { wikiPage: null }),
      track('NONE', { wikiPage: null }),
      track('UNLABELLED', { wikiPage: 'Other' }),
    ];
    const labels = {
      RIGHT: 'Song (song)',
      WRONG: 'Song (Artist song)',
      MISSED: 'Song (song)',
      NONE: null,
    };
    const { wiki } = scoreCoverage(tracks, labels);

    expect(wiki).toEqual({ labelled: 4, correct: 2, wrong: 1, missed: 1, precision: 0.5 });
  });

  it('chorus rate only counts tracks that have lyrics', () => {
    const tracks = [
      track('A'),
      track('B', { chorusFound: false }),
      track('C', { hasLyrics: false, chorusFound: false, trustedYear: false }),
    ];
    const coverage = scoreCoverage(tracks, {});

    expect(coverage.chorusFoundRate).toBe(0.5);
    expect(coverage.trustedYearRate).toBeCloseTo(0.667, 3);
  });
});
