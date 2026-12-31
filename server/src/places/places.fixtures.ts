import { LANDMARK_GROUP, PLACE_REGION, PLACE_STATUS, SPACE_ID } from '../consts/place.consts';
import type { City, Landmark, PlaceRegion, Places, Road } from '../types/place.types';

const USA: PlaceRegion = PLACE_REGION.usa;

export function cityRow(id: string, name: string, overrides: Partial<City> = {}): City {
  return {
    id,
    name,
    region: PLACE_REGION.europe,
    famous: false,
    country: 'Freedonia',
    lat: 0,
    lon: 0,
    sources: [`https://example.org/${id}`],
    status: PLACE_STATUS.approved,
    ...overrides,
  };
}

export const LONDON = cityRow('london', 'London', {
  famous: true,
  country: 'UK',
  lat: 51.5074,
  lon: -0.1278,
});
export const PARIS = cityRow('paris', 'Paris', {
  famous: true,
  country: 'France',
  lat: 48.8566,
  lon: 2.3522,
});
export const BRUSSELS = cityRow('brussels', 'Brussels', {
  country: 'Belgium',
  lat: 50.8503,
  lon: 4.3517,
});
export const BOSTON = cityRow('boston', 'Boston', {
  region: USA,
  famous: true,
  country: 'USA',
  lat: 42.3601,
  lon: -71.0589,
});
export const PROVIDENCE = cityRow('providence', 'Providence', {
  region: USA,
  country: 'USA',
  lat: 41.824,
  lon: -71.4128,
});

function landmark(
  id: string,
  group: Landmark['group'],
  name: string,
  metres: number,
  overrides: Partial<Landmark> = {},
): Landmark {
  return {
    id,
    group,
    name,
    metres,
    sources: [`https://example.org/${id}`],
    status: PLACE_STATUS.approved,
    ...overrides,
  };
}

export const TRACK = landmark('runningTrack', LANDMARK_GROUP.sports, 'a running track', 400, {
  repeat: { one: 'lap of', many: 'laps of' },
});

export const BRIDGE = landmark(
  'goldenGateBridge',
  LANDMARK_GROUP.bridges,
  'the Golden Gate Bridge',
  2737,
  { country: 'USA' },
);

export const TOWER = landmark('eiffelTower', LANDMARK_GROUP.buildings, 'the Eiffel Tower', 330, {
  country: 'France',
});

export const STADIUM = landmark('wembleyStadium', LANDMARK_GROUP.stadiums, 'Wembley Stadium', 105, {
  country: 'UK',
});

export const MOON = landmark(SPACE_ID.moon, LANDMARK_GROUP.space, 'the Moon', 384_400_000);

export const PARIS_BRUSSELS: Road = {
  from: PARIS.id,
  to: BRUSSELS.id,
  metres: 312_000,
  status: PLACE_STATUS.approved,
};

export const PLACES_FIXTURE: Places = {
  cities: [LONDON, PARIS, BRUSSELS, BOSTON, PROVIDENCE],
  landmarks: [TRACK],
  roads: [PARIS_BRUSSELS],
};

// The cities the places review removed; none may come back with a later fetch.
export const REMOVED_CITY_IDS = `
  andorraLaVella bratislava brussels chisinau ljubljana oslo
  podgorica pristina reykjavik sarajevo skopje tallinn
  tirana vaduz valletta vilnius zagreb augusta
  batonRouge bismarck boise carsonCity cheyenne concord
  desMoines pierre providence saltLakeCity santaFe tallahassee
  topeka trenton asuncion bogota cali caracas
  cartagena cordoba medellin quito rosario sucre
  valparaiso beersheba eilat haifa tiberias
`
  .trim()
  .split(/\s+/);
