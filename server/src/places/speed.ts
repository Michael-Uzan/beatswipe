import { TEMPLATES } from '../config/templates.config';
import { TRAVEL_MODE } from '../consts/place.consts';
import type { Comparison } from '../types/place.types';

export function kmPerHourOf(mode: Comparison['mode']): number {
  const { walkingKmPerHour, runningKmPerHour, drivingKmPerHour } = TEMPLATES.anchors;
  const speeds: Partial<Record<Comparison['mode'], number>> = {
    [TRAVEL_MODE.walk]: walkingKmPerHour,
    [TRAVEL_MODE.run]: runningKmPerHour,
    [TRAVEL_MODE.drive]: drivingKmPerHour,
  };

  return speeds[mode] ?? 0;
}

// Every mode that is not travelled is sound: a trip, a scream, a concert, space with air.
export function secondsFor(metres: number, mode: Comparison['mode']): number {
  const kmPerHour = kmPerHourOf(mode);
  const metresPerSec = kmPerHour ? (kmPerHour * 1000) / 3600 : TEMPLATES.anchors.soundMetresPerSec;

  return metres / metresPerSec;
}
