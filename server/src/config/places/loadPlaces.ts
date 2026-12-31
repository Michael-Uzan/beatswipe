import { readFileSync } from 'node:fs';

import { z } from 'zod';

import { PLACE_STATUS } from '../../consts/place.consts';
import { citySchema, landmarkSchema, roadSchema } from '../../schemas/place.schemas';
import type { Places, PlaceStatus, Road } from '../../types/place.types';

interface RawPlaces {
  cities: unknown;
  landmarks: unknown;
  roads: unknown;
}

const rowLabelSchema = z.object({
  id: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

function roadName(road: Pick<Road, 'from' | 'to'>): string {
  return `${road.from}-${road.to}`;
}

function rowName(row: unknown, index: number): string {
  const label = rowLabelSchema.safeParse(row).data;
  if (label?.id) {
    return label.id;
  }

  return label?.from && label.to ? roadName({ from: label.from, to: label.to }) : `#${index}`;
}

function parseRows<Row>(rows: unknown, schema: z.ZodType<Row>): Row[] {
  return z
    .array(z.unknown())
    .parse(rows)
    .map((row, index) => {
      const result = schema.safeParse(row);
      if (!result.success) {
        const problems = z.prettifyError(result.error);
        throw new Error(`bad place row ${rowName(row, index)}: ${problems}`);
      }

      return result.data;
    });
}

function repeated(names: string[]): string[] {
  return names.filter((name, index) => names.indexOf(name) !== index);
}

// Cities and landmarks share one id space: comparisons list both in `placeIds`.
function checkIds(places: Places): void {
  const ids = [...places.cities, ...places.landmarks].map((row) => row.id);
  const duplicates = repeated(ids);
  if (duplicates.length > 0) {
    throw new Error(`duplicate place ids: ${duplicates.join(', ')}`);
  }
}

function checkRoads({ cities, roads }: Places): void {
  const known = new Set(cities.map((city) => city.id));
  const lost = roads.filter((road) => !known.has(road.from) || !known.has(road.to));
  if (lost.length > 0) {
    throw new Error(`roads naming an unknown city: ${lost.map(roadName).join(', ')}`);
  }
  // Ends are sorted so that a road listed again backwards still counts as the same one.
  const pairs = roads.map((road) => [road.from, road.to].sort().join('|'));
  const twice = roads.filter((_, index) => pairs.indexOf(pairs[index] ?? '') !== index);
  if (twice.length > 0) {
    throw new Error(`duplicate roads: ${twice.map(roadName).join(', ')}`);
  }
}

export function parsePlaces(raw: RawPlaces): Places {
  const cities = parseRows(raw.cities, citySchema);
  const landmarks = parseRows(raw.landmarks, landmarkSchema);
  const roads = parseRows(raw.roads, roadSchema);
  const places = { cities, landmarks, roads };
  checkIds(places);
  checkRoads(places);

  return places;
}

function isApproved(row: { status: PlaceStatus }): boolean {
  return row.status === PLACE_STATUS.approved;
}

export function approvedPlaces(places: Places): Places {
  const cities = places.cities.filter(isApproved);
  const landmarks = places.landmarks.filter(isApproved);
  const known = new Set(cities.map((city) => city.id));
  const roads = places.roads.filter(
    (road) => isApproved(road) && known.has(road.from) && known.has(road.to),
  );

  return { cities, landmarks, roads };
}

function readRows(name: keyof RawPlaces): unknown {
  const file = new URL(`./${name}.json`, import.meta.url);

  return JSON.parse(readFileSync(file, 'utf8'));
}

// Only approved rows reach cards; drafts wait for review.
export function loadPlaces(options: { approvedOnly?: boolean } = {}): Places {
  const cities = readRows('cities');
  const landmarks = readRows('landmarks');
  const roads = readRows('roads');
  const all = parsePlaces({ cities, landmarks, roads });

  return (options.approvedOnly ?? true) ? approvedPlaces(all) : all;
}
