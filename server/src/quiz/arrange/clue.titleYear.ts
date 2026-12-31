import { CARD_FORMAT } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import {
  CLUE_YEARS,
  DOUBLE_QUOTES,
  REMASTER_TITLE,
  TITLE_PART_BREAK,
  TITLE_YEAR,
} from '../../consts/arrange.consts';
import { CHECK_ID } from '../../consts/templates.consts';
import type { Clue } from '../../types/arrange.types';
import type { QuizTrack, Rng } from '../../types/templates.types';
import { unquoted } from '../../utils/text.utils';
import { phrase } from './arrange.utils';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import type { ClueInput } from './clue.utils';
import { buildClue, payoffTracks } from './clue.utils';

const { century: CENTURY } = CLUE_YEARS;

// A year in the title that is not the release year, as a full year ('88 -> 1988).
function misleadingYear(track: QuizTrack): number | null {
  if (track.year === null) {
    return null;
  }
  const { year } = track;
  const years = [...track.title.matchAll(TITLE_YEAR)].flatMap(([token]) => {
    const digits = Number(token.replace("'", ''));
    const isShort = token.startsWith("'");
    const pivotYear =
      digits >= CLUE_YEARS.shortPivot ? CLUE_YEARS.nineteenHundreds : CLUE_YEARS.twoThousands;
    const full = isShort ? pivotYear + digits : digits;
    const differs = isShort ? year % CENTURY !== digits : year !== digits;

    return differs ? [full] : [];
  });

  return years[0] ?? null;
}

// The full title in one pair of quotes; any quotes of its own become single ones.
function quotedFullTitle(title: string): string {
  return `"${unquoted(title).replace(DOUBLE_QUOTES, "'")}"`;
}

// Only a later full year in the same title part as "remaster" is the remaster's year.
function remasterYear(track: QuizTrack): number | null {
  const { year } = track;
  if (year === null) {
    return null;
  }
  const years = track.title
    .split(TITLE_PART_BREAK)
    .filter((part) => REMASTER_TITLE.test(part))
    .flatMap((part) => [...part.matchAll(TITLE_YEAR)])
    .filter(([token]) => !token.startsWith("'"))
    .map(([token]) => Number(token));

  return years.find((found) => found > year) ?? null;
}

function titleYearText(track: QuizTrack, shown: number, rng: Rng): string {
  const remaster = remasterYear(track);
  if (remaster !== null) {
    const slots = { label: track.label, year: String(remaster) };

    return phrase(ARRANGE_WORDING.clueRemaster, slots, rng);
  }
  const slots = { label: quotedFullTitle(track.title), year: String(shown) };

  return phrase(ARRANGE_WORDING.clueTitleYear, slots, rng);
}

// "Released before the remaster" must not settle the card on its own.
function remasterDecides(input: ClueInput, track: QuizTrack): boolean {
  const remaster = remasterYear(track);
  const { payoff, currentYear } = input;
  if (remaster === null) {
    return false;
  }
  if (payoff.checkId === CHECK_ID.ageAnchorLegal) {
    // Released at least a year before the remaster, so at least this old.
    return currentYear - remaster + 1 >= TEMPLATES.release.drinkingAgeUs;
  }

  return payoff.claimFrom !== undefined && payoff.claimFrom >= remaster;
}

export function titleYearClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  // "Not from 1988" cannot rule an option out for the player, so only swipe cards get it.
  if (payoff.answer.format !== CARD_FORMAT.swipe) {
    return null;
  }
  const found = payoffTracks(input).flatMap((track) => {
    const shown = misleadingYear(track);

    return shown === null || remasterDecides(input, track) ? [] : [{ track, shown }];
  })[0];
  if (!found) {
    return null;
  }

  return buildClue(payoff, titleYearText(found.track, found.shown, rng), []);
}
