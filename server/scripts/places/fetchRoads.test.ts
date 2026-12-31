import { describe, expect, it } from 'vitest';

import { BOSTON, cityRow, PROVIDENCE } from '../../src/places/places.fixtures';
import { countingThrottle, fakeHttp, ok } from '../../src/sources/http/fakeHttp';
import type { Road } from '../../src/types/place.types';
import { fetchRoads } from './fetchRoads';
import type { RouteOutcome } from './places.types';
import { BOSTON_PROVIDENCE, HELSINKI_TALLINN, NO_ROUTE } from './places.fixtures';

const HARTFORD = cityRow('hartford', 'Hartford', {
  region: 'usa',
  famous: true,
  lat: 41.7658,
  lon: -72.6734,
});
const CITIES = [BOSTON, PROVIDENCE, HARTFORD];

function setup(replies: Parameters<typeof fakeHttp>[0]) {
  const { http, urls } = fakeHttp(replies);
  const { throttle } = countingThrottle();
  const client = { http, wikidata: throttle, osrm: throttle };
  const answers = new Map<string, RouteOutcome>();
  const saved: Road[][] = [];

  function run(previous: Road[] = [], cities = CITIES) {
    return fetchRoads(cities, previous, client, {
      answers,
      save: (roads) => {
        saved.push(roads);
      },
    });
  }

  return { run, urls, saved };
}

const REPLIES = [ok(BOSTON_PROVIDENCE), ok(HELSINKI_TALLINN), { status: 400, body: NO_ROUTE }];

describe('fetchRoads', () => {
  it('keeps road routes as drafts and drops ferry and missing ones', async () => {
    const { run } = setup(REPLIES);

    const { roads, dropped } = await run();

    expect(roads).toEqual([{ from: 'boston', to: 'providence', metres: 81119, status: 'draft' }]);
    expect(dropped.map((drop) => drop.reason)).toEqual(['ferry or train', 'no route']);
  });

  it('asks no road between two little-known US cities', async () => {
    const { run, urls } = setup([ok(BOSTON_PROVIDENCE)]);
    const salem = { ...PROVIDENCE, id: 'salem', lat: 42.5195, lon: -70.8967 };

    await run([], [PROVIDENCE, salem]);

    expect(urls).toEqual([]);
  });

  it('never asks twice for a finished or a dropped pair', async () => {
    const { run, urls } = setup(REPLIES);

    const first = await run();
    const second = await run(first.roads);

    expect(urls).toHaveLength(3);
    expect(second.roads).toEqual(first.roads);
  });

  it('asks again when a city moved, and drops the old approval', async () => {
    const moved = { ...PROVIDENCE, lat: 41.9 };
    const longer = { code: 'Ok', routes: [{ distance: 90_000, legs: [] }] };
    const { run } = setup([...REPLIES, ok(longer), { status: 400, body: NO_ROUTE }]);
    const first = await run();
    const approved: Road[] = first.roads.map((road) => ({ ...road, status: 'approved' }));

    const { roads } = await run(approved, [BOSTON, moved, HARTFORD]);

    expect(roads).toEqual([{ from: 'boston', to: 'providence', metres: 90000, status: 'draft' }]);
  });

  it('asks again after a reply that is not JSON instead of dropping the pair', async () => {
    const { run, urls } = setup([{ status: 200, body: 'busy', raw: true }, ...REPLIES]);

    const { roads } = await run();

    expect(urls).toHaveLength(4);
    expect(roads).toHaveLength(1);
  });

  it('asks again for a pair the service never answered', async () => {
    const outage = [new Error('offline'), new Error('offline'), new Error('offline')];
    const { run, urls } = setup([...outage, new Error('offline'), ...REPLIES]);

    await expect(run()).rejects.toThrow();
    const { roads, dropped } = await run();

    expect(urls).toHaveLength(7);
    expect([roads.length, dropped.length]).toEqual([1, 2]);
  });

  it('keeps reviewed roads it has not reached yet when a run stops', async () => {
    const reviewed: Road = {
      from: 'providence',
      to: 'hartford',
      metres: 1,
      status: 'approved',
    };
    const { run, saved } = setup([ok(BOSTON_PROVIDENCE), { status: 403, body: null }]);

    await expect(run([reviewed])).rejects.toThrow();
    expect(saved.at(-1)).toContainEqual(reviewed);
  });
});
