import type { ReleaseYear } from '@beatswipe/shared';

import { ENRICH } from '../config/enrich.config';

interface YearSources {
  musicbrainz: number | null;
  deezer: number | null;
  youtube: number | null;
}

const MIN_YEAR = 1900;

export function yearOf(date: string | null): number | null {
  const year = Number(date?.slice(0, 4));

  return Number.isInteger(year) && year >= MIN_YEAR ? year : null;
}

// The original release wins. A later year elsewhere is a reissue or compilation; only an
// earlier one says our pick may be a reissue itself, so the year is not trusted for cards.
export function resolveReleaseYear(years: YearSources): ReleaseYear {
  const ordered = [years.musicbrainz, years.deezer, years.youtube];
  const year = ordered.find((value) => value !== null) ?? null;
  if (year === null) {
    return { year, trusted: false };
  }
  const earlier = ordered.some(
    (value) => value !== null && year - value > ENRICH.yearConflictTolerance,
  );

  return { year, trusted: !earlier };
}
