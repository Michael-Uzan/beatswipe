import type { Clue } from '../../types/arrange.types';
import { CARD_FORMAT } from '@beatswipe/shared';

import { CLUE_YEARS } from '../../consts/arrange.consts';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import { TEMPLATES } from '../../config/templates.config';
import type { CardFact, QuizTrack } from '../../types/templates.types';
import { factsOnTracks, phrase } from './arrange.utils';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import type { ClueInput } from './clue.utils';
import { buildClue, correctLabelsOf, idsWhere, optionsOf, payoffTracks } from './clue.utils';

function decadeOf(year: number): number {
  return Math.floor(year / CLUE_YEARS.decade) * CLUE_YEARS.decade;
}

// A playlist song outside the payoff from the same decade as the clue song.
function decadeMate(input: ClueInput, song: QuizTrack): QuizTrack | undefined {
  return input.tracks.find(
    (other) =>
      !input.payoff.trackNumbers.includes(other.number) &&
      other.year !== null &&
      song.year !== null &&
      decadeOf(other.year) === decadeOf(song.year),
  );
}

function mateTouches(mate: QuizTrack): CardFact[] {
  return factsOnTracks([mate.number], [FACT_KEY.year]);
}

function sameDecadeText(input: ClueInput, song: QuizTrack, mate: QuizTrack): string {
  return phrase(
    ARRANGE_WORDING.clueSameDecade,
    { label: song.label, other: mate.label },
    input.rng,
  );
}

// Oldest/newest: a wrong song from a clearly later (or earlier) decade than the answer is out.
export function extremeDecadeClue(input: ClueInput): Clue | null {
  const { payoff } = input;
  const isOldest = payoff.checkId === CHECK_ID.oldest;
  if (
    payoff.answer.format !== CARD_FORMAT.single ||
    (!isOldest && payoff.checkId !== CHECK_ID.newest)
  ) {
    return null;
  }
  const [correct] = correctLabelsOf(payoff);
  const winner = payoffTracks(input).find((track) => track.label === correct);
  if (winner?.year == null) {
    return null;
  }
  const winnerDecade = decadeOf(winner.year);
  for (const song of payoffTracks(input)) {
    const mate = decadeMate(input, song);
    if (song.year === null || !mate) {
      continue;
    }
    const isAfter = decadeOf(song.year) > winnerDecade;
    const isBefore = decadeOf(song.year) < winnerDecade;
    if (isOldest ? isAfter : isBefore) {
      const rulesOut = idsWhere(optionsOf(payoff), (label) => label === song.label);

      return buildClue(payoff, sameDecadeText(input, song, mate), rulesOut, mateTouches(mate));
    }
  }

  return null;
}

// Generation single: generations that end before, or start after, the song's decade are out.
export function generationDecadeClue(input: ClueInput): Clue | null {
  const { payoff } = input;
  const [song] = payoffTracks(input);
  const mate = song ? decadeMate(input, song) : undefined;
  if (payoff.checkId !== CHECK_ID.generation || payoff.answer.format !== CARD_FORMAT.single) {
    return null;
  }
  if (!song || song.year === null || !mate) {
    return null;
  }
  const start = decadeOf(song.year);
  const end = start + CLUE_YEARS.decade - 1;
  const misses = TEMPLATES.release.generations
    .filter((item) => item.to < start || item.from > end)
    .map((item): string => item.name);
  const rulesOut = idsWhere(optionsOf(payoff), (label) => misses.includes(label));

  return buildClue(payoff, sameDecadeText(input, song, mate), rulesOut, mateTouches(mate));
}
