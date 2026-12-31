import { PLACE_STATUS } from '../../src/consts/place.consts';
import type { Landmark } from '../../src/types/place.types';
import { chooseClaim, lengthFlags, toMetres } from './lengths.utils';
import { PLACES_FETCH } from './placesFetch.config';
import { NOT_WALKABLE } from './placesFetch.consts';
import type { Claim, LandmarkSeed, Measure } from './places.types';

function measured(measure: Measure): number {
  return toMetres(measure.amount, measure.unit);
}

function originFlags(seed: LandmarkSeed, claims: Claim[]): string[] {
  // Sports always come from their rules page, so that alone is not worth a flag.
  if (!seed.typed || !seed.wikidata) {
    return [];
  }
  const host = new URL(seed.typed.url).hostname;
  const why = claims.length > 0 ? 'not Wikidata' : 'Wikidata has none';

  return [`Length is from ${host}, ${why}.`];
}

export function toLandmark(seed: LandmarkSeed, claims: Claim[]): Landmark {
  const { id, group, name, repeat, country, typed, wikidata, alsoFound = [], note } = seed;
  const metres = typed ? measured(typed) : chooseClaim(claims);
  if (metres === null) {
    throw new Error(`no length for ${id}: give it a typed source or replace it`);
  }
  const others = alsoFound.map(measured);
  const fromClaims = claims.map((claim) => claim.metres);
  const lengthsFound = [...new Set([metres, ...fromClaims, ...others])];
  const flags = [
    ...lengthFlags(lengthsFound),
    ...originFlags(seed, claims),
    ...(note ? [note] : []),
    ...(seed.notWalkable ? [NOT_WALKABLE] : []),
  ];
  // The first source is the one a card links to, so it must state the length used.
  const itemPage =
    wikidata && claims.length > 0 ? [`${PLACES_FETCH.wikidataPageUrl}${wikidata.qid}`] : [];
  const used = typed ? [typed.url, ...itemPage] : itemPage;
  const sources = [...used, ...alsoFound.map((measure) => measure.url)];
  const review = { lengthsFound, flags };
  const status = PLACE_STATUS.draft;

  // Schema order, so a second fetch writes the same bytes as the first.
  const row: Landmark = {
    id,
    group,
    name,
    ...(repeat ? { repeat } : {}),
    ...(country ? { country } : {}),
    metres,
    sources,
    status,
    review,
  };

  return row;
}
