import { areComparable } from '../../src/places/comparable.utils';
import { straightMetres } from '../../src/places/geo.utils';
import type { City } from '../../src/types/place.types';
import { PLACES_FETCH } from './placesFetch.config';
import { DRIVING_MODE, DROP_REASON } from './placesFetch.consts';
import { routeSchema } from './placesFetch.schemas';
import type { RouteOutcome } from './places.types';

export function routeOutcome(body: unknown): RouteOutcome {
  const reply = routeSchema.parse(body);
  if (reply.code === 'NoRoute') {
    return { dropped: DROP_REASON.noRoute };
  }
  const route = reply.routes?.[0];
  if (reply.code !== 'Ok' || !route) {
    throw new Error(`unexpected route reply: ${reply.code}`);
  }
  const steps = route.legs.flatMap((leg) => leg.steps);
  if (steps.some((step) => step.mode !== DRIVING_MODE)) {
    return { dropped: DROP_REASON.ferry };
  }
  const metres = Math.round(route.distance);

  return { metres };
}

export function detourFlags(road: number, straight: number): string[] {
  if (road <= straight * PLACES_FETCH.detourRatio) {
    return [];
  }
  const ratio = (road / straight).toFixed(1);
  const lengths = `${Math.round(road / 1000)} km against ${Math.round(straight / 1000)} km`;

  return [`Road is ${ratio} times the straight line (${lengths}).`];
}

export function candidatePairs(cities: City[]): [City, City][] {
  const pairs = cities.flatMap((from, i) =>
    cities.slice(i + 1).map((to): [City, City] => [from, to]),
  );

  return pairs.filter(([from, to]) => {
    const km = straightMetres(from, to) / 1000;

    return (
      from.region === to.region &&
      areComparable(from, to) &&
      km >= PLACES_FETCH.minStraightKm &&
      km <= PLACES_FETCH.maxStraightKm
    );
  });
}
