import type { Clue } from '../../types/arrange.types';
import { CARD_FORMAT } from '@beatswipe/shared';

import { CLUE_YEARS, TITLE_YEAR } from '../../consts/arrange.consts';
import type { QuizTrack } from '../../types/templates.types';
import { normalizeForCompare } from '../../utils/text.utils';
import { phrase } from './arrange.utils';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import type { ClueInput } from './clue.utils';
import { buildClue, correctLabelsOf, idsWhere, optionsOf, payoffTracks } from './clue.utils';

const { century: CENTURY } = CLUE_YEARS;

function wordsOf(text: string): string[] {
  return normalizeForCompare(text).split(' ');
}

export function blankTitleClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const [word] = correctLabelsOf(payoff);
  const song = payoffTracks(input).find((track) => word && wordsOf(track.title).includes(word));
  if (!song || !word) {
    return null;
  }
  const rulesOut = idsWhere(optionsOf(payoff), (label) => !wordsOf(song.title).includes(label));

  return buildClue(
    payoff,
    phrase(ARRANGE_WORDING.clueBlankTitle, { label: song.label }, rng),
    rulesOut,
  );
}

export function blankLetterClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const [word] = correctLabelsOf(payoff);
  const [song] = payoffTracks(input);
  if (!song || !word) {
    return null;
  }
  const letter = normalizeForCompare(word).charAt(0);
  const rulesOut = idsWhere(
    optionsOf(payoff),
    (label) => !normalizeForCompare(label).startsWith(letter),
  );
  const slots = { label: song.label, letter: letter.toUpperCase() };

  return buildClue(payoff, phrase(ARRANGE_WORDING.clueBlankLetter, slots, rng), rulesOut);
}

export function keyClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const [song] = payoffTracks(input);
  if (!song?.key) {
    return null;
  }
  const { mode } = song.key;
  const rulesOut = idsWhere(optionsOf(payoff), (label) => !label.endsWith(` ${mode}`));

  return buildClue(
    payoff,
    phrase(ARRANGE_WORDING.clueKey, { label: song.label, mode }, rng),
    rulesOut,
  );
}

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

export function titleYearClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  // "Not from 1988" cannot rule an option out for the player, so only swipe cards get it.
  if (payoff.answer.format !== CARD_FORMAT.swipe) {
    return null;
  }
  const found = payoffTracks(input).flatMap((track) => {
    const shown = misleadingYear(track);

    return shown === null ? [] : [{ track, shown }];
  })[0];
  if (!found) {
    return null;
  }
  const text = phrase(
    ARRANGE_WORDING.clueTitleYear,
    { label: found.track.label, year: String(found.shown) },
    rng,
  );

  return buildClue(payoff, text, []);
}

export function siblingClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const song = payoffTracks(input).find((track) =>
    input.tracks.some(
      (other) => other.number !== track.number && track.album !== '' && other.album === track.album,
    ),
  );
  if (!song || payoff.answer.format !== CARD_FORMAT.swipe) {
    return null;
  }

  return buildClue(payoff, phrase(ARRANGE_WORDING.clueSibling, { label: song.label }, rng), []);
}
