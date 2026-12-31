import { describe, expect, it } from 'vitest';

import { PLACES } from '../config/places.config';
import { loadPlaces } from '../config/places/loadPlaces';
import { PLACE_REGION, TRAVEL_MODE } from '../consts/place.consts';
import type { Comparison, Places, TravelMode } from '../types/place.types';
import { buildComparisons } from './buildComparisons';
import { straightMetres } from './geo.utils';
import {
  BOSTON,
  BRIDGE,
  BRUSSELS,
  cityRow,
  LONDON,
  MOON,
  PARIS,
  PARIS_BRUSSELS,
  PLACES_FIXTURE,
  PROVIDENCE,
  REMOVED_CITY_IDS,
  STADIUM,
  TOWER,
  TRACK,
} from './places.fixtures';

const OSM = 'https://www.openstreetmap.org/copyright';

function citiesOnly(...cities: Places['cities']): Comparison[] {
  return buildComparisons({ cities, landmarks: [], roads: [] });
}

function pairsOf(comparisons: Comparison[]): string[] {
  return [...new Set(comparisons.map((comparison) => comparison.placeIds.join('+')))];
}

function landmarksOnly(...landmarks: Places['landmarks']): Comparison[] {
  return buildComparisons({ cities: [], landmarks, roads: [] });
}

function ofMode(mode: TravelMode): Comparison[] {
  return buildComparisons(PLACES_FIXTURE).filter((comparison) => comparison.mode === mode);
}

describe('buildComparisons', () => {
  it('pairs cities of one region or two famous ones, never a pair in both directions', () => {
    const pairs = pairsOf(citiesOnly(LONDON, PARIS, BOSTON, PROVIDENCE));

    expect(pairs).toEqual(['london+paris', 'london+boston', 'paris+boston', 'boston+providence']);
  });

  it('does not compare two little-known US cities, however close', () => {
    const hartford = cityRow('hartford', 'Hartford', { region: PLACE_REGION.usa, lat: 41.76 });
    const salem = { ...PROVIDENCE, id: 'salem', lon: -70.9 };
    const pairs = pairsOf(citiesOnly(PROVIDENCE, { ...hartford, lon: -72.68 }, salem));

    expect(pairs).toEqual([]);
  });

  it('names the country once when both cities share it', () => {
    const [trip] = citiesOnly(PROVIDENCE, BOSTON);

    expect(trip?.text).toBe('the distance from Providence to Boston (USA)');
  });

  it('does not repeat a city name as its country', () => {
    const monaco = cityRow('monaco', 'Monaco', { country: 'Monaco', lat: 43.73, lon: 7.42 });

    expect(citiesOnly(monaco, PARIS)[0]?.text).toBe('the distance from Monaco to Paris (France)');
  });

  it('walks and runs a bridge one way or there and back, never more', () => {
    const found = landmarksOnly(BRIDGE);

    expect(found.map((one) => [one.text, one.metres])).toEqual([
      ['Walk the Golden Gate Bridge (USA) from end to end', 2737],
      ['Walk the Golden Gate Bridge (USA) there and back', 5474],
      ['Run the Golden Gate Bridge (USA) from end to end', 2737],
      ['Run the Golden Gate Bridge (USA) there and back', 5474],
    ]);
    expect(found[0]?.seconds).toBeCloseTo(2737 / (5 / 3.6));
    expect(found[2]?.seconds).toBeCloseTo(2737 / (10 / 3.6));
  });

  it('counts 1 to 4 laps, with one lap in the singular', () => {
    const runs = landmarksOnly(TRACK).filter((one) => one.mode === TRAVEL_MODE.run);

    expect(runs.map((one) => one.text)).toEqual([
      'Run 1 lap of a running track',
      'Run 2 laps of a running track',
      'Run 3 laps of a running track',
      'Run 4 laps of a running track',
    ]);
    expect(runs.at(-1)?.metres).toBe(1600);
  });

  it('never walks a tower, a stadium or the way to the Moon', () => {
    const found = landmarksOnly(TOWER, STADIUM, MOON);

    expect(found.map((one) => [one.mode, one.text])).toEqual([
      ['tower', 'the Eiffel Tower (France)'],
      ['stadium', 'Wembley Stadium (UK)'],
      ['space', 'the Moon'],
    ]);
    expect(found[0]?.seconds).toBeCloseTo(330 / 343);
  });

  it('makes no drive between two little-known US cities from a stored road', () => {
    const salem = { ...PROVIDENCE, id: 'salem', lat: 42.5 };
    const road = { ...PARIS_BRUSSELS, from: PROVIDENCE.id, to: salem.id };
    const places = { cities: [PROVIDENCE, salem], landmarks: [], roads: [road] };

    expect(buildComparisons(places)).toEqual([]);
  });

  it('holds sound against the whole straight line only, never a part of it', () => {
    const trips = citiesOnly(LONDON, PARIS);

    expect(trips.map((trip) => [trip.text, trip.metres])).toEqual([
      ['the distance from London (UK) to Paris (France)', straightMetres(LONDON, PARIS)],
    ]);
    expect(trips[0]?.sourceUrl).toBe(LONDON.sources[0]);
  });

  it('skips a city pair too far apart for sound', () => {
    const far = cityRow('far', 'Far', { lat: 0, lon: (PLACES.maxSoundKm + 100) / 111.19 });
    const near = cityRow('near', 'Near', { lat: 0, lon: (PLACES.maxSoundKm - 100) / 111.19 });
    const origin = cityRow('origin', 'Origin');

    expect(citiesOnly(origin, far)).toEqual([]);
    expect(citiesOnly(origin, near)).toHaveLength(1);
  });

  it('makes no zero-length trip from two cities at one spot', () => {
    expect(citiesOnly(LONDON, { ...LONDON, id: 'twin' })).toEqual([]);
  });

  it('drives a road one way or there and back, at road length and 100 km/h', () => {
    const drives = ofMode(TRAVEL_MODE.drive);

    expect(drives.map((drive) => [drive.text, drive.metres])).toEqual([
      ['Drive from Paris (France) to Brussels (Belgium)', PARIS_BRUSSELS.metres],
      ['Drive from Paris (France) to Brussels (Belgium) and back', PARIS_BRUSSELS.metres * 2],
    ]);
    expect(drives[0]?.seconds).toBeCloseTo(PARIS_BRUSSELS.metres / (100 / 3.6));
    expect(drives[0]?.placeIds).toEqual([PARIS.id, BRUSSELS.id]);
    expect(drives[0]?.sourceUrl).toBe(OSM);
  });

  it('never repeats a key', () => {
    const landmarks = [TRACK, BRIDGE, TOWER, STADIUM, MOON];
    const keys = buildComparisons({ ...PLACES_FIXTURE, landmarks }).map(
      (comparison) => comparison.key,
    );

    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('comparisons from the approved places', () => {
  const places = loadPlaces();
  const comparisons = buildComparisons(places);

  it('keeps enough to say in every travel mode', () => {
    const modes: string[] = Object.values(TRAVEL_MODE);
    const travelled = comparisons.filter((comparison) => modes.includes(comparison.mode));
    const keys = new Set(travelled.map((comparison) => comparison.key));

    expect(keys.size).toBeGreaterThanOrEqual(400);
    for (const mode of modes) {
      const inMode = travelled.filter((comparison) => comparison.mode === mode);

      expect(inMode.length, mode).toBeGreaterThanOrEqual(60);
    }
  });

  it('never goes more than there and back, laps and bases aside', () => {
    const laps = new Set(['runningTrack', 'baseballBases']);
    const tooMany = comparisons.filter(
      ({ key, placeIds }) => /:(?:[3-9]|\d\d+)$/.test(key) && !laps.has(placeIds[0] ?? ''),
    );

    expect(tooMany).toEqual([]);
  });

  it('walks no tower, ship, plane or swimming pool', () => {
    const buildings = new Set(
      places.landmarks.filter((row) => row.group === 'buildings').map((row) => row.id),
    );
    const onFoot = comparisons.filter(({ mode }) => mode === 'walk' || mode === 'run');
    const ids = onFoot.flatMap((comparison) => comparison.placeIds);

    expect(buildings.size).toBeGreaterThan(0);
    expect(ids.filter((id) => buildings.has(id) || /pool|titanic|A380/i.test(id))).toEqual([]);
  });

  it('does not bring back a removed city', () => {
    const ids = loadPlaces({ approvedOnly: false }).cities.map((city) => city.id);

    expect(REMOVED_CITY_IDS).toHaveLength(47);
    expect(ids.filter((id) => REMOVED_CITY_IDS.includes(id))).toEqual([]);
  });

  it('never leaves a player guessing which country a city trip is in', () => {
    const cities = new Map(places.cities.map((city) => [city.id, city]));
    const unclear = comparisons.filter(({ placeIds, text }) => {
      const ends = placeIds.flatMap((id) => cities.get(id) ?? []);
      const obvious = ends.every((city) => city.name === city.country);

      return ends.length > 1 && !obvious && !/\(.+\)/.test(text);
    });

    expect(cities.size).toBeGreaterThan(0);
    expect(unclear).toEqual([]);
  });
});
