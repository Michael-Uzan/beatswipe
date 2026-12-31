import {
  ENRICH_SOURCE,
  type EnrichSource,
  SOURCE_OUTCOME,
  type SourceOutcome,
} from '@beatswipe/shared';

import { ENRICH } from '../config/enrich.config';
import { SOURCE_STATUS } from '../consts/enrich.consts';
import type {
  EnrichDeps,
  EnrichResult,
  EnrichmentPatch,
  SourceResult,
  TrackEnrichment,
} from '../types/enrich.types';
import type { TrackRecord } from '../types/store.types';
import { SOURCE_RUNNERS } from './enrichSources';
import { resolveReleaseYear, yearOf } from './resolveReleaseYear';

const DAY_MS = 86_400_000;

// Found facts don't change; a miss is retried after a week (catalogs grow).
export function needsFetch(result: SourceResult<unknown> | undefined, now: Date): boolean {
  if (!result) {
    return true;
  }
  if (result.status === SOURCE_STATUS.found) {
    return false;
  }

  return now.getTime() - result.at.getTime() > ENRICH.notFoundRetryDays * DAY_MS;
}

async function runSource(
  source: EnrichSource,
  track: TrackRecord,
  deps: EnrichDeps,
  latest: TrackEnrichment,
): Promise<SourceOutcome> {
  if (!needsFetch(track.enrichment?.[source], deps.now())) {
    return SOURCE_OUTCOME.cached;
  }
  if (source === ENRICH_SOURCE.tempo && !deps.tempo) {
    return SOURCE_OUTCOME.skipped;
  }
  try {
    const result = await SOURCE_RUNNERS[source](track, deps);
    // The runner for `source` returns that source's result, so the pair is consistent.
    await deps.tracks.saveEnrichment(track.isrc, { source, result } as EnrichmentPatch);
    Object.assign(latest, { [source]: result });

    return result.status;
  } catch (error) {
    // Left missing on purpose: the next enrich retries it.
    deps.onSourceError(source, error);

    return SOURCE_OUTCOME.failed;
  }
}

function foundData<T>(result: SourceResult<T> | undefined): T | null {
  return result?.status === SOURCE_STATUS.found ? result.data : null;
}

export async function enrichTrack(
  track: TrackRecord,
  youtubeYear: number | null,
  deps: EnrichDeps,
): Promise<EnrichResult> {
  const latest: TrackEnrichment = { ...track.enrichment };
  const sources = Object.values(ENRICH_SOURCE);
  const results = await Promise.all(
    sources.map(async (source) => [source, await runSource(source, track, deps, latest)] as const),
  );
  const musicbrainz = foundData(latest.musicbrainz);
  const article = foundData(latest.wikipedia)?.extract ?? null;
  const releaseYear = resolveReleaseYear({
    musicbrainz: musicbrainz?.firstReleaseDate ?? null,
    deezer: yearOf(foundData(latest.deezerRelease)?.releaseDate ?? null),
    youtube: youtubeYear,
    article: musicbrainz?.isCover ? null : article,
  });
  // A failed write only loses the cached year; it is recomputed on the next enrich.
  await deps.tracks.saveEnrichment(track.isrc, { releaseYear }).catch(() => undefined);

  const outcomes = Object.fromEntries(results) as Record<EnrichSource, SourceOutcome>;

  return { sources: outcomes, releaseYear };
}
