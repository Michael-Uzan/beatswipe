import { MATCH_VIA, type MatchVia } from '@beatswipe/shared';

import type { DeezerClient } from '../types/deezer.types';
import type { MatchOptions, ScoredTrack, TrackMatch, WantedTrack } from '../types/match.types';
import { looseQuery, strictQuery } from './deezerQuery';
import { pickBest } from './scoreCandidate';

function withVia(scored: ScoredTrack | null, via: MatchVia): TrackMatch | null {
  return scored ? { ...scored, via } : null;
}

// Strict search, then loose; a parser "Title - Artist" swap is retried on the loose results for free.
export async function matchTrack(
  wanted: WantedTrack,
  deezer: DeezerClient,
  options: MatchOptions,
): Promise<TrackMatch | null> {
  const strict = pickBest(wanted, await deezer.search(strictQuery(wanted)));
  if (strict) {
    return withVia(strict, MATCH_VIA.strict);
  }
  const looseHits = await deezer.search(looseQuery(wanted));
  const loose = pickBest(wanted, looseHits);
  if (loose || !options.allowSwap) {
    return withVia(loose, MATCH_VIA.loose);
  }
  const swapped = { ...wanted, artist: wanted.title, title: wanted.artist };

  return withVia(pickBest(swapped, looseHits), MATCH_VIA.swapped);
}
