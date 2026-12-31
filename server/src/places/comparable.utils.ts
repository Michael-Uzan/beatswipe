import { PLACE_REGION } from '../consts/place.consts';
import type { City } from '../types/place.types';

// Few players can picture two little-known US cities, so a US pair needs a famous one.
export function areComparable(from: City, to: City): boolean {
  if (from.region !== to.region) {
    return from.famous && to.famous;
  }

  return from.region !== PLACE_REGION.usa || from.famous || to.famous;
}
