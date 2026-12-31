import { PLACES } from '../config/places.config';
import type { Comparison } from '../types/place.types';
import type { Rng } from '../types/templates.types';

// Unrounded on both sides: the trip and the music must really last the same time.
export function findComparison(
  seconds: number,
  mode: Comparison['mode'],
  comparisons: Comparison[],
  rng: Rng,
): Comparison | null {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  const fitting = comparisons.filter(
    (comparison) =>
      comparison.mode === mode &&
      Math.abs(comparison.seconds - seconds) / seconds <= PLACES.tolerance,
  );

  return fitting.length > 0 ? rng.pick(fitting) : null;
}
