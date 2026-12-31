import { z } from 'zod';

import {
  GROUPS_WITH_COUNTRY,
  LANDMARK_GROUP,
  PLACE_REGION,
  PLACE_STATUS,
} from '../consts/place.consts';

const text = z.string().trim().min(1);
const sources = z.array(z.url()).min(1);
const status = z.enum(Object.values(PLACE_STATUS));
const metres = z.number().positive();

// Notes from the fetch script for the person reviewing; cards never read them.
const review = z.object({ lengthsFound: z.array(z.number()), flags: z.array(text) }).optional();

export const citySchema = z.object({
  id: text,
  name: text,
  country: text,
  region: z.enum(Object.values(PLACE_REGION)),
  famous: z.boolean(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  sources,
  status,
});

function hasRightCountry(landmark: { group: string; country?: string | undefined }): boolean {
  return GROUPS_WITH_COUNTRY.includes(landmark.group) === (landmark.country !== undefined);
}

// Set on places done several times over: "4 laps of a running track".
const repeat = z.object({ one: text, many: text }).optional();

const landmarkFields = z.object({
  id: text,
  group: z.enum(Object.values(LANDMARK_GROUP)),
  name: text,
  repeat,
  country: text.optional(),
  metres,
  sources,
  status,
  review,
});

export const landmarkSchema = landmarkFields.refine(hasRightCountry, {
  error: 'sports and space have no country; every other group needs one',
  path: ['country'],
});

export const roadSchema = z.object({ from: text, to: text, metres, status, review });
