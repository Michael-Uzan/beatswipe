import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { z } from 'zod';

import { loadPlaces } from '../../src/config/places/loadPlaces';
import { createThrottle } from '../../src/sources/http/createThrottle';
import { fetchCities } from './fetchCities';
import { fetchLandmarks } from './fetchLandmarks';
import { fetchRoads } from './fetchRoads';
import { keepApproval } from './merge.utils';
import { PLACES_FETCH } from './placesFetch.config';
import type { FetchClient, RouteOutcome } from './places.types';

const PLACES_DIR = new URL('../../src/config/places/', import.meta.url);
// Git-ignored: every road pair already asked, so a stopped run does not ask again.
const CACHE_DIR = new URL('./.cache/', import.meta.url);
const ANSWERS_FILE = new URL('roadAnswers.json', CACHE_DIR);

const answersSchema = z.record(
  z.string(),
  z.union([z.object({ metres: z.number() }), z.object({ dropped: z.string() })]),
);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function createClient(): FetchClient {
  const clock = { now: () => Date.now(), sleep };
  const wikidata = createThrottle({ ...clock, minIntervalMs: PLACES_FETCH.wikidataIntervalMs });
  const osrm = createThrottle({ ...clock, minIntervalMs: PLACES_FETCH.osrmIntervalMs });

  return { http: { fetch, sleep }, wikidata, osrm };
}

function writeRows(name: string, rows: unknown[]): void {
  writeFileSync(new URL(`${name}.json`, PLACES_DIR), `${JSON.stringify(rows, null, 2)}\n`);
}

function readAnswers(): Map<string, RouteOutcome> {
  if (!existsSync(ANSWERS_FILE)) {
    return new Map();
  }
  const saved = answersSchema.parse(JSON.parse(readFileSync(ANSWERS_FILE, 'utf8')));

  return new Map(Object.entries(saved));
}

const previous = loadPlaces({ approvedOnly: false });
const client = createClient();

const cities = keepApproval(await fetchCities(client), previous.cities, (city) => city.id);
writeRows('cities', cities);
console.log(`cities: ${cities.length}`);

const landmarks = keepApproval(await fetchLandmarks(client), previous.landmarks, (row) => row.id);
writeRows('landmarks', landmarks);
console.log(`landmarks: ${landmarks.length}`);

const answers = readAnswers();
mkdirSync(CACHE_DIR, { recursive: true });
const { roads, dropped } = await fetchRoads(cities, previous.roads, client, {
  answers,
  save: (rows) => {
    writeRows('roads', rows);
    writeFileSync(ANSWERS_FILE, JSON.stringify(Object.fromEntries(answers)));
  },
});
console.log(`roads: ${roads.length}, dropped: ${dropped.length}`);
for (const { pair, reason } of dropped) {
  console.log(`dropped ${pair}: ${reason}`);
}
loadPlaces({ approvedOnly: false });
console.log('the written files load');
