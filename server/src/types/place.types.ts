import type { z } from 'zod';

import type {
  ECHO_MODE,
  LANDMARK_GROUP,
  PLACE_REGION,
  PLACE_STATUS,
  TRAVEL_MODE,
} from '../consts/place.consts';
import type { citySchema, landmarkSchema, roadSchema } from '../schemas/place.schemas';

export type City = z.infer<typeof citySchema>;

export type Landmark = z.infer<typeof landmarkSchema>;

export type Road = z.infer<typeof roadSchema>;

export interface Places {
  cities: City[];
  landmarks: Landmark[];
  roads: Road[];
}

export type TravelMode = (typeof TRAVEL_MODE)[keyof typeof TRAVEL_MODE];

export type EchoMode = (typeof ECHO_MODE)[keyof typeof ECHO_MODE];

export type PlaceStatus = (typeof PLACE_STATUS)[keyof typeof PLACE_STATUS];

export type PlaceRegion = (typeof PLACE_REGION)[keyof typeof PLACE_REGION];

export type LandmarkGroup = (typeof LANDMARK_GROUP)[keyof typeof LANDMARK_GROUP];

// One thing that lasts a known time, e.g. 2 running laps, a drive there and back, a scream's fall.
export interface Comparison {
  key: string;
  mode: TravelMode | EchoMode;
  metres: number;
  seconds: number;
  placeIds: string[];
  text: string;
  sourceUrl: string;
}
