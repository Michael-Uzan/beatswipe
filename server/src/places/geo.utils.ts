import { EARTH_RADIUS_METRES } from '../consts/place.consts';
import type { City } from '../types/place.types';

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

// Haversine great-circle distance.
export function straightMetres(from: City, to: City): number {
  const latHalf = Math.sin(radians(to.lat - from.lat) / 2);
  const lonHalf = Math.sin(radians(to.lon - from.lon) / 2);
  const chord =
    latHalf ** 2 + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * lonHalf ** 2;

  return 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(chord));
}
