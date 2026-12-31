import type { Landmark } from '../../src/types/place.types';
import { LANDMARK_COUNTRIES } from './country.consts';
import { fetchEntities } from './fetchEntities';
import { toLandmark } from './landmarks.utils';
import { toClaims } from './lengths.utils';
import { PARK_SEEDS } from './parkSeed.consts';
import { quantityClaimSchema, type WikidataEntity } from './placesFetch.schemas';
import type { FetchClient, LandmarkSeed } from './places.types';
import { SIGHT_SEEDS } from './sightSeed.consts';
import { SPORT_SEEDS } from './sportSeed.consts';
import { STREET_SEEDS } from './streetSeed.consts';
import { STRUCTURE_SEEDS } from './structureSeed.consts';

const SEEDS = [...PARK_SEEDS, ...STREET_SEEDS, ...STRUCTURE_SEEDS, ...SPORT_SEEDS, ...SIGHT_SEEDS];

function claimsOf(seed: LandmarkSeed, entities: Map<string, WikidataEntity>) {
  if (!seed.wikidata) {
    return [];
  }
  const { qid, property } = seed.wikidata;
  const claims = entities.get(qid)?.claims[property] ?? [];

  return toClaims(claims.map((claim) => quantityClaimSchema.parse(claim)));
}

export async function fetchLandmarks(client: FetchClient): Promise<Landmark[]> {
  const items = SEEDS.flatMap((seed) => (seed.wikidata ? [seed.wikidata] : []));
  const entities = await fetchEntities(items, client);

  return SEEDS.map((seed) => {
    const country = LANDMARK_COUNTRIES[seed.id];
    const located = country ? { ...seed, country } : seed;

    return toLandmark(located, claimsOf(seed, entities));
  });
}
