import { PLACE_STATUS } from '../../src/consts/place.consts';
import type { City, PlaceRegion } from '../../src/types/place.types';
import { CITY_NAMES, FAMOUS_CITIES } from './citySeed.consts';
import { PLACES_FETCH } from './placesFetch.config';

export interface FoundCity {
  qid: string;
  label: string;
  country: string;
  lat: number;
  lon: number;
}

// "Washington, D.C." and "São Paulo" become washingtonDC and saoPaulo.
export function slugId(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/\p{M}|\./gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

  return words
    .map((word, i) =>
      i === 0 ? word.toLowerCase() : `${word.charAt(0).toUpperCase()}${word.slice(1)}`,
    )
    .join('');
}

export function toCity(found: FoundCity, region: PlaceRegion): City {
  const name = CITY_NAMES[found.qid] ?? found.label;
  const id = slugId(name);
  const { country } = found;
  const famous = FAMOUS_CITIES.includes(name);
  const lat = Number(found.lat.toFixed(4));
  const lon = Number(found.lon.toFixed(4));
  const sources = [`${PLACES_FETCH.wikidataPageUrl}${found.qid}`];
  const status = PLACE_STATUS.draft;

  return { id, name, country, region, famous, lat, lon, sources, status };
}
