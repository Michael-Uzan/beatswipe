import { HTTP_STATUS } from '../../src/consts/http.consts';
import type { City } from '../../src/types/place.types';
import { currentCapitals } from './capitals.utils';
import { toCity, type FoundCity } from './cities.utils';
import { CAPITAL_QUERIES, EXCLUDED_CAPITALS, EXTRA_CITIES } from './citySeed.consts';
import { fetchEntities } from './fetchEntities';
import { PLACES_FETCH } from './placesFetch.config';
import { PROPERTY } from './placesFetch.consts';
import { coordinateSchema, sparqlSchema, type WikidataEntity } from './placesFetch.schemas';
import type { FetchClient } from './places.types';
import { requestJson } from './requestJson';

// Only statements without an end date: former capitals are left out.
function capitalQuery(where: string): string {
  return `SELECT ?country ?countryLabel ?city ?cityLabel ?rank ?lat ?lon WHERE {
    ${where} ?country p:P36 ?statement .
    ?statement ps:P36 ?city ; wikibase:rank ?rank .
    FILTER(?rank != wikibase:DeprecatedRank)
    FILTER NOT EXISTS { ?statement pq:P582 ?ended }
    ?city p:P625 ?place . ?place a wikibase:BestRank ;
      psv:P625 [ wikibase:geoLatitude ?lat ; wikibase:geoLongitude ?lon ] .
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul" . }
  }`;
}

async function fetchCapitals(where: string, client: FetchClient): Promise<FoundCity[]> {
  const params = new URLSearchParams({ format: 'json', query: capitalQuery(where) });
  const url = `${PLACES_FETCH.sparqlUrl}?${params.toString()}`;
  const reply = await requestJson(url, client, client.wikidata, 'Wikidata query');
  if (reply.status !== HTTP_STATUS.ok) {
    throw new Error(`Wikidata query refused with status ${reply.status}`);
  }
  const { bindings } = sparqlSchema.parse(reply.body).results;

  return currentCapitals(bindings, EXCLUDED_CAPITALS);
}

function coordinates(entity: WikidataEntity | undefined) {
  const claims = entity?.claims[PROPERTY.coordinates] ?? [];
  const best = claims.find((claim) => claim.rank === 'preferred') ?? claims[0];
  const { latitude, longitude } = coordinateSchema.parse(best?.mainsnak.datavalue?.value);

  return { lat: latitude, lon: longitude };
}

function byName(a: City, b: City): number {
  return a.name.localeCompare(b.name, 'en');
}

export async function fetchCities(client: FetchClient): Promise<City[]> {
  const extras = EXTRA_CITIES.flatMap((group) => group.cities);
  const entities = await fetchEntities(extras, client);
  const groups: City[][] = [];
  for (const { region, where, country } of CAPITAL_QUERIES) {
    const rows = await fetchCapitals(where, client);
    const capitals = country ? rows.map((row) => ({ ...row, country })) : rows;
    const added = EXTRA_CITIES.find((group) => group.region === region)?.cities ?? [];
    const found = added.map((seed) => ({ ...seed, ...coordinates(entities.get(seed.qid)) }));
    groups.push([...capitals, ...found].map((city) => toCity(city, region)).sort(byName));
  }
  for (const { region, cities } of EXTRA_CITIES) {
    if (!CAPITAL_QUERIES.some((query) => query.region === region)) {
      const found = cities.map((seed) => ({ ...seed, ...coordinates(entities.get(seed.qid)) }));
      groups.push(found.map((city) => toCity(city, region)).sort(byName));
    }
  }

  return groups.flat();
}
