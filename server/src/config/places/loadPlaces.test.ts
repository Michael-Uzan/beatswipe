import { describe, expect, it } from 'vitest';

import { PLACE_STATUS } from '../../consts/place.consts';
import { buildComparisons } from '../../places/buildComparisons';
import {
  BRIDGE,
  BRUSSELS,
  MOON,
  PARIS,
  PARIS_BRUSSELS,
  PLACES_FIXTURE,
  STADIUM,
  TRACK,
} from '../../places/places.fixtures';
import type { Landmark } from '../../types/place.types';
import { approvedPlaces, loadPlaces, parsePlaces } from './loadPlaces';

function withRows(overrides: Partial<Record<keyof typeof PLACES_FIXTURE, unknown[]>>) {
  return { ...PLACES_FIXTURE, ...overrides };
}

describe('places library', () => {
  it('reads good rows, with or without review notes', () => {
    const reviewed = { ...TRACK, review: { lengthsFound: [400, 440], flags: ['two lengths'] } };

    expect(parsePlaces(PLACES_FIXTURE)).toEqual(PLACES_FIXTURE);
    expect(parsePlaces(withRows({ landmarks: [reviewed] })).landmarks).toEqual([reviewed]);
  });

  it('a bad city or landmark fails with its id', () => {
    const badCity = withRows({ cities: [{ ...PARIS, lat: 200 }, BRUSSELS] });
    const badLandmark = withRows({ landmarks: [{ ...TRACK, metres: 0 }] });
    const halfRepeat = withRows({ landmarks: [{ ...TRACK, repeat: { one: 'lap of' } }] });
    const noSource = withRows({ landmarks: [{ ...TRACK, sources: [] }] });

    expect(() => parsePlaces(badCity)).toThrow(/paris/);
    expect(() => parsePlaces(badLandmark)).toThrow(/runningTrack/);
    expect(() => parsePlaces(halfRepeat)).toThrow(/runningTrack/);
    expect(() => parsePlaces(noSource)).toThrow(/runningTrack/);
  });

  it('a bridge without a country fails, and so does a track with one', () => {
    const nowhere = withRows({ landmarks: [{ ...BRIDGE, country: undefined }] });
    const somewhere = withRows({ landmarks: [{ ...TRACK, country: 'UK' }] });
    const noCityCountry = withRows({ cities: [{ ...PARIS, country: undefined }, BRUSSELS] });

    expect(() => parsePlaces(nowhere)).toThrow(/goldenGateBridge/);
    expect(() => parsePlaces(somewhere)).toThrow(/runningTrack/);
    expect(() => parsePlaces(noCityCountry)).toThrow(/paris/);
    expect(() => parsePlaces(withRows({ landmarks: [BRIDGE] }))).not.toThrow();
  });

  it('a bad road fails with its two cities', () => {
    const bad = withRows({ roads: [{ ...PARIS_BRUSSELS, metres: -1 }] });

    expect(() => parsePlaces(bad)).toThrow(/paris-brussels/);
  });

  it('a road naming an unknown city fails', () => {
    const bad = withRows({ roads: [{ ...PARIS_BRUSSELS, to: 'atlantis' }] });

    expect(() => parsePlaces(bad)).toThrow(/paris-atlantis/);
  });

  it('rejects a repeated id, also across cities and landmarks', () => {
    const twice = withRows({ cities: [...PLACES_FIXTURE.cities, PARIS] });
    const clash = withRows({ landmarks: [{ ...TRACK, id: PARIS.id }] });

    expect(() => parsePlaces(twice)).toThrow(/duplicate.*paris/);
    expect(() => parsePlaces(clash)).toThrow(/duplicate.*paris/);
  });

  it('rejects the same road listed twice, in either direction', () => {
    const back = { ...PARIS_BRUSSELS, from: BRUSSELS.id, to: PARIS.id };
    const bad = withRows({ roads: [PARIS_BRUSSELS, back] });

    expect(() => parsePlaces(bad)).toThrow(/duplicate.*brussels-paris/);
  });

  it('drops draft rows and any road that touches a draft city', () => {
    const draft = PLACE_STATUS.draft;
    const draftCity = parsePlaces(
      withRows({
        cities: [PARIS, { ...BRUSSELS, status: draft }],
        landmarks: [{ ...TRACK, status: draft }],
      }),
    );
    const draftRoad = parsePlaces(withRows({ roads: [{ ...PARIS_BRUSSELS, status: draft }] }));

    expect(approvedPlaces(draftCity)).toEqual({ cities: [PARIS], landmarks: [], roads: [] });
    expect(approvedPlaces(draftRoad).roads).toEqual([]);
    expect(approvedPlaces(PLACES_FIXTURE)).toEqual(PLACES_FIXTURE);
  });

  it('the committed JSON loads, and only approved rows by default', () => {
    expect(() => loadPlaces({ approvedOnly: false })).not.toThrow();
    expect(loadPlaces()).toEqual(approvedPlaces(loadPlaces({ approvedOnly: false })));
    expect(loadPlaces({})).toEqual(loadPlaces());
  });
});

describe('sound facts wait for review', () => {
  const draft = PLACE_STATUS.draft;
  const landmarks = [STADIUM, MOON].map((row) => ({ ...row, status: draft }));

  function echoModes(rows: Landmark[]): string[] {
    const places = approvedPlaces(parsePlaces(withRows({ landmarks: rows })));

    return buildComparisons({ ...places, cities: [], roads: [] }).map((one) => one.mode);
  }

  it('says nothing about stadiums or space while their rows are draft', () => {
    expect(echoModes(landmarks)).toEqual([]);
  });

  it('says it once they are approved', () => {
    const approved = landmarks.map((row) => ({ ...row, status: PLACE_STATUS.approved }));

    expect(echoModes(approved)).toEqual(['stadium', 'space']);
  });
});
