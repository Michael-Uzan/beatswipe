import { HTTP_STATUS } from '../../src/consts/http.consts';
import { PLACE_STATUS } from '../../src/consts/place.consts';
import { straightMetres } from '../../src/places/geo.utils';
import type { City, Road } from '../../src/types/place.types';
import { keepApproval } from './merge.utils';
import { PLACES_FETCH } from './placesFetch.config';
import type { FetchClient, RouteOutcome } from './places.types';
import { requestJson } from './requestJson';
import { candidatePairs, detourFlags, routeOutcome } from './route.utils';

interface RoadStore {
  // Every pair already asked, dropped ones included; the caller persists it.
  answers: Map<string, RouteOutcome>;
  save: (roads: Road[]) => void;
}

// Coordinates are part of the key so that a moved city is asked about again.
function answerKey(from: City, to: City): string {
  return `${from.id}|${to.id}|${from.lat},${from.lon}|${to.lat},${to.lon}`;
}

function roadId(road: Road): string {
  return `${road.from}|${road.to}`;
}

async function askRoute(from: City, to: City, client: FetchClient): Promise<RouteOutcome> {
  const points = `${from.lon},${from.lat};${to.lon},${to.lat}`;
  const url = `${PLACES_FETCH.osrmUrl}${points}?overview=false&steps=true`;
  const reply = await requestJson(url, client, client.osrm, 'OSRM');
  // OSRM answers "no route" with status 400.
  if (reply.status !== HTTP_STATUS.ok && reply.status !== HTTP_STATUS.badRequest) {
    throw new Error(`OSRM refused with status ${reply.status}`);
  }

  return routeOutcome(reply.body);
}

function toRoad(from: City, to: City, metres: number): Road {
  const road: Road = { from: from.id, to: to.id, metres, status: PLACE_STATUS.draft };
  const flags = detourFlags(metres, straightMetres(from, to));

  return flags.length > 0 ? { ...road, review: { lengthsFound: [metres], flags } } : road;
}

function buildRoads(
  pairs: [City, City][],
  answers: RoadStore['answers'],
  previous: Road[],
): Road[] {
  const known = new Map(previous.map((road) => [roadId(road), road]));
  const rows = pairs.flatMap(([from, to]) => {
    const answer = answers.get(answerKey(from, to));
    if (!answer) {
      // Not reached yet: keep what an earlier run and its review left behind.
      const old = known.get(`${from.id}|${to.id}`);

      return old ? [old] : [];
    }

    return 'metres' in answer ? [toRoad(from, to, answer.metres)] : [];
  });

  return keepApproval(rows, previous, roadId);
}

export async function fetchRoads(
  cities: City[],
  previous: Road[],
  client: FetchClient,
  store: RoadStore,
) {
  const pairs = candidatePairs(cities);
  const missing = pairs.filter(([from, to]) => !store.answers.has(answerKey(from, to)));
  try {
    for (let i = 0; i < missing.length; i += PLACES_FETCH.roadBatch) {
      for (const [from, to] of missing.slice(i, i + PLACES_FETCH.roadBatch)) {
        store.answers.set(answerKey(from, to), await askRoute(from, to, client));
      }
      store.save(buildRoads(pairs, store.answers, previous));
      console.log(`roads: asked ${Math.min(i + PLACES_FETCH.roadBatch, missing.length)}`);
    }
  } finally {
    // A stopped run keeps the answers it already has.
    store.save(buildRoads(pairs, store.answers, previous));
  }
  const roads = buildRoads(pairs, store.answers, previous);
  const dropped = pairs.flatMap(([from, to]) => {
    const answer = store.answers.get(answerKey(from, to));
    const pair = `${from.name} to ${to.name}`;

    return answer && 'dropped' in answer ? [{ pair, reason: answer.dropped }] : [];
  });

  return { roads, dropped };
}
