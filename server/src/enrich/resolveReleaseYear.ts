import type { ReleaseYear } from '@beatswipe/shared';

import { ENRICH } from '../config/enrich.config';
import { articleReleaseYear } from './articleReleaseYear';

interface YearSources {
  musicbrainz: string | null;
  deezer: number | null;
  youtube: number | null;
  // The song's Wikipedia extract; null for a cover, whose article is the original's.
  article: string | null;
}

const MIN_YEAR = 1900;
const YEAR_ONLY = /^\d{4}$/;

export function yearOf(date: string | null): number | null {
  const year = Number(date?.slice(0, 4));

  return Number.isInteger(year) && year >= MIN_YEAR ? year : null;
}

function mentionsYear(article: string, year: number): boolean {
  return new RegExp(`\\b${year}\\b`).test(article);
}

// MusicBrainz dates are sometimes rough ("1996") or simply wrong. The article wins over a year-only
// date, or when Deezer agrees with it; a full date that only the article disputes is unsure.
function checkAgainstArticle({ musicbrainz, deezer, article }: YearSources): ReleaseYear {
  const year = yearOf(musicbrainz);
  const stated = article ? articleReleaseYear(article) : null;
  // Deezer backing MusicBrainz means another recording of the song, with its own year.
  if (!article || year === null || stated === null || deezer === year) {
    return { year, trusted: true };
  }
  const bothEarlier = deezer === stated && stated < year;
  if (!bothEarlier && mentionsYear(article, year)) {
    return { year, trusted: true };
  }
  const articleWins = deezer === stated || YEAR_ONLY.test(musicbrainz ?? '');

  return articleWins ? { year: stated, trusted: true } : { year, trusted: false };
}

// The original release wins. A later year elsewhere is a reissue or compilation; only an
// earlier one says our pick may be a reissue itself, so the year is not trusted for cards.
export function resolveReleaseYear(years: YearSources): ReleaseYear {
  const checked = checkAgainstArticle(years);
  const ordered = [checked.year, years.deezer, years.youtube];
  const year = ordered.find((value) => value !== null) ?? null;
  if (year === null) {
    return { year, trusted: false };
  }
  const earlier = ordered.some(
    (value) => value !== null && year - value > ENRICH.yearConflictTolerance,
  );

  return { year, trusted: checked.trusted && !earlier };
}
