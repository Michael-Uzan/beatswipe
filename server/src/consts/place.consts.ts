export const TRAVEL_MODE = { sound: 'sound', drive: 'drive', walk: 'walk', run: 'run' } as const;

// Sound turned around: how long it takes to cross one place.
export const ECHO_MODE = { tower: 'tower', stadium: 'stadium', space: 'space' } as const;

export const PLACE_STATUS = { draft: 'draft', approved: 'approved' } as const;

export const PLACE_REGION = {
  europe: 'europe',
  usa: 'usa',
  southAmerica: 'southAmerica',
  israel: 'israel',
} as const;

export const LANDMARK_GROUP = {
  parks: 'parks',
  streets: 'streets',
  bridges: 'bridges',
  buildings: 'buildings',
  sports: 'sports',
  stadiums: 'stadiums',
  space: 'space',
} as const;

// Places in these groups stand in one country; sports and space do not.
export const GROUPS_WITH_COUNTRY: readonly string[] = [
  LANDMARK_GROUP.parks,
  LANDMARK_GROUP.streets,
  LANDMARK_GROUP.bridges,
  LANDMARK_GROUP.buildings,
  LANDMARK_GROUP.stadiums,
];

export const WALKED_GROUPS: readonly string[] = [
  LANDMARK_GROUP.parks,
  LANDMARK_GROUP.streets,
  LANDMARK_GROUP.bridges,
  LANDMARK_GROUP.sports,
];

export const ON_FOOT = [
  { mode: TRAVEL_MODE.walk, verb: 'Walk' },
  { mode: TRAVEL_MODE.run, verb: 'Run' },
] as const;

export const ECHO_GROUPS = {
  [LANDMARK_GROUP.buildings]: ECHO_MODE.tower,
  [LANDMARK_GROUP.stadiums]: ECHO_MODE.stadium,
  [LANDMARK_GROUP.space]: ECHO_MODE.space,
} as const;

export const SPACE_ID = { moon: 'moon', iss: 'internationalSpaceStation' } as const;

export const TRIP_TEXT = {
  endToEnd: '{verb} {place} from end to end',
  thereAndBack: '{verb} {place} there and back',
  repeated: '{verb} {count} {unit} {place}',
  drive: 'Drive from {from} to {to}',
  driveBack: 'Drive from {from} to {to} and back',
  sound: 'the distance from {from} to {to}',
} as const;

export const ROAD_SOURCE_URL = 'https://www.openstreetmap.org/copyright';

export const EARTH_RADIUS_METRES = 6_371_000;
