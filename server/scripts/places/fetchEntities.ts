import { HTTP_STATUS } from '../../src/consts/http.consts';
import { PLACES_FETCH } from './placesFetch.config';
import { entitiesSchema, type WikidataEntity } from './placesFetch.schemas';
import type { CitySeed, FetchClient } from './places.types';
import { requestJson } from './requestJson';

async function fetchBatch(ids: string[], client: FetchClient): Promise<WikidataEntity[]> {
  const params = new URLSearchParams({
    action: 'wbgetentities',
    ids: ids.join('|'),
    props: 'labels|claims',
    languages: 'en|mul',
    format: 'json',
  });
  const url = `${PLACES_FETCH.wikidataApiUrl}?${params.toString()}`;
  const reply = await requestJson(url, client, client.wikidata, 'Wikidata');
  if (reply.status !== HTTP_STATUS.ok) {
    throw new Error(`Wikidata refused with status ${reply.status}`);
  }

  return Object.values(entitiesSchema.parse(reply.body).entities);
}

// Fails on any id whose English label is not the expected one, so a wrong id cannot slip in.
export async function fetchEntities(seeds: CitySeed[], client: FetchClient) {
  const found = new Map<string, WikidataEntity>();
  for (let i = 0; i < seeds.length; i += PLACES_FETCH.entitiesPerRequest) {
    const ids = seeds.slice(i, i + PLACES_FETCH.entitiesPerRequest).map((seed) => seed.qid);
    for (const entity of await fetchBatch(ids, client)) {
      found.set(entity.id, entity);
    }
  }
  for (const { qid, label } of seeds) {
    const entity = found.get(qid);
    const actual = entity?.labels.en?.value ?? entity?.labels.mul?.value;
    if (actual !== label) {
      throw new Error(`${qid} is "${actual ?? 'missing'}", expected "${label}"`);
    }
  }

  return found;
}
