import { PLACES } from '../config/places.config';
import { ROAD_SOURCE_URL, TRAVEL_MODE, TRIP_TEXT } from '../consts/place.consts';
import type { City, Comparison, Places, Road } from '../types/place.types';
import { areComparable } from './comparable.utils';
import { straightMetres } from './geo.utils';
import { landmarkComparisons } from './landmarkComparisons';
import { tripNames } from './placeText.utils';
import { secondsFor } from './speed';

function tripText(wording: string, from: City, to: City): string {
  const { fromName, toName } = tripNames(from, to);

  return wording.replace('{from}', fromName).replace('{to}', toName);
}

function soundTrip(from: City, to: City): Comparison[] {
  if (!areComparable(from, to)) {
    return [];
  }
  const metres = straightMetres(from, to);
  if (metres <= 0 || metres > PLACES.maxSoundKm * 1000) {
    return [];
  }
  const mode = TRAVEL_MODE.sound;
  const key = `${mode}:${from.id}:${to.id}`;
  const seconds = secondsFor(metres, mode);
  const placeIds = [from.id, to.id];
  const text = tripText(TRIP_TEXT.sound, from, to);
  const sourceUrl = from.sources[0] ?? '';

  return [{ key, mode, metres, seconds, placeIds, text, sourceUrl }];
}

function soundTrips(cities: City[]): Comparison[] {
  return cities.flatMap((from, i) => cities.slice(i + 1).flatMap((to) => soundTrip(from, to)));
}

function driveTrip(road: Road, from: City, to: City): Comparison[] {
  const mode = TRAVEL_MODE.drive;
  const wordings = [TRIP_TEXT.drive, TRIP_TEXT.driveBack].slice(0, PLACES.maxWays);

  return wordings.map((wording, index) => {
    const ways = index + 1;
    const key = `${mode}:${from.id}:${to.id}:${ways}`;
    const metres = road.metres * ways;
    const seconds = secondsFor(metres, mode);
    const placeIds = [from.id, to.id];
    const text = tripText(wording, from, to);

    return { key, mode, metres, seconds, placeIds, text, sourceUrl: ROAD_SOURCE_URL };
  });
}

function driveTrips(roads: Road[], cities: City[]): Comparison[] {
  const byId = new Map(cities.map((city) => [city.id, city]));

  return roads.flatMap((road) => {
    const from = byId.get(road.from);
    const to = byId.get(road.to);

    return from && to && areComparable(from, to) ? driveTrip(road, from, to) : [];
  });
}

export function buildComparisons(places: Places): Comparison[] {
  const sound = soundTrips(places.cities);
  const drive = driveTrips(places.roads, places.cities);
  const landmarks = places.landmarks.flatMap(landmarkComparisons);

  return [...sound, ...drive, ...landmarks];
}
