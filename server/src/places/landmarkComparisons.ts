import { PLACES } from '../config/places.config';
import { ECHO_GROUPS, ON_FOOT, TRIP_TEXT, WALKED_GROUPS } from '../consts/place.consts';
import type { Comparison, Landmark, LandmarkGroup } from '../types/place.types';
import { withCountry } from './placeText.utils';
import { secondsFor } from './speed';

function footText(landmark: Landmark, verb: string, count: number): string {
  const { name, country, repeat } = landmark;
  const place = withCountry(name, country);
  const unit = count === 1 ? repeat?.one : repeat?.many;
  const oneWay = count === 1 ? TRIP_TEXT.endToEnd : TRIP_TEXT.thereAndBack;
  const wording = unit ? TRIP_TEXT.repeated : oneWay;

  return wording
    .replace('{verb}', verb)
    .replace('{count}', String(count))
    .replace('{unit}', unit ?? '')
    .replace('{place}', place);
}

// Walked and run: one way or there and back, or a few laps.
function onFoot(landmark: Landmark): Comparison[] {
  const most = landmark.repeat ? PLACES.maxRepeats : PLACES.maxWays;
  const counts = Array.from({ length: most }, (_, i) => i + 1);
  const sourceUrl = landmark.sources[0] ?? '';

  return ON_FOOT.flatMap(({ mode, verb }) =>
    counts.map((count) => {
      const key = `${mode}:${landmark.id}:${count}`;
      const metres = landmark.metres * count;
      const seconds = secondsFor(metres, mode);
      const placeIds = [landmark.id];
      const text = footText(landmark, verb, count);

      return { key, mode, metres, seconds, placeIds, text, sourceUrl };
    }),
  );
}

// Towers, stadiums and space: the sound crosses them once.
function echo(landmark: Landmark): Comparison[] {
  const modes: Partial<Record<LandmarkGroup, Comparison['mode']>> = ECHO_GROUPS;
  const mode = modes[landmark.group];
  if (!mode) {
    return [];
  }
  const { id, metres, country, name } = landmark;
  const key = `${mode}:${id}`;
  const seconds = secondsFor(metres, mode);
  const text = withCountry(name, country);
  const sourceUrl = landmark.sources[0] ?? '';

  return [{ key, mode, metres, seconds, placeIds: [id], text, sourceUrl }];
}

export function landmarkComparisons(landmark: Landmark): Comparison[] {
  return WALKED_GROUPS.includes(landmark.group) ? onFoot(landmark) : echo(landmark);
}
