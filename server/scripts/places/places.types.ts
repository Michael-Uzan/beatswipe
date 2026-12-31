import type { Throttle, HttpDeps } from '../../src/types/http.types';
import type { Landmark, LandmarkGroup } from '../../src/types/place.types';
import type { LengthUnit } from './placesFetch.consts';

export interface Measure {
  amount: number;
  unit: LengthUnit;
  url: string;
}

export interface Claim {
  metres: number;
  preferred: boolean;
}

export interface LandmarkSeed {
  id: string;
  group: LandmarkGroup;
  name: string;
  repeat?: Landmark['repeat'];
  // Added from LANDMARK_COUNTRIES; sports and space have none.
  country?: string;
  // Absent for sports: their size is typed from the rules page.
  wikidata?: { qid: string; label: string; property: string };
  // Used instead of Wikidata, from a page that states it.
  typed?: Measure;
  // Lengths seen elsewhere, listed for the reviewer.
  alsoFound?: Measure[];
  note?: string;
  // Nobody does this from one end to the other, so it waits as a draft.
  notWalkable?: boolean;
}

export interface CitySeed {
  qid: string;
  label: string;
  country?: string;
}

export interface FetchClient {
  http: HttpDeps;
  wikidata: Throttle;
  osrm: Throttle;
}

export type RouteOutcome = { metres: number } | { dropped: string };
