import type { Clue } from '../../types/arrange.types';
import type { CheckId, Finding, QuizTrack, Rng } from '../../types/templates.types';
import { CHECK_ID } from '../../consts/templates.consts';
import { blankHalfAlphabetClue } from './clue.blanks';
import { sharedKeyClue } from './clue.keys';
import { extremeDecadeClue, generationDecadeClue } from './clue.decades';
import { blankLetterClue, blankTitleClue, keyClue, siblingClue } from './clue.hints';
import { titleYearClue } from './clue.titleYear';
import type { ClueInput, ClueMaker } from './clue.utils';
import { correctLabelsOf } from './clue.utils';
import { narrows } from './narrows';

const BLANK: ClueMaker[] = [blankTitleClue, blankLetterClue, blankHalfAlphabetClue];
const YEAR_SWIPE: ClueMaker[] = [titleYearClue];

// Checks missing here (artistMost, minorMajor…) have no clue that narrows without deciding.
const MAKERS: Partial<Record<CheckId, ClueMaker[]>> = {
  [CHECK_ID.fillBlank]: BLANK,
  [CHECK_ID.sharedBlank]: BLANK,
  [CHECK_ID.whichKey]: [keyClue],
  [CHECK_ID.sharedKey]: [sharedKeyClue],
  [CHECK_ID.oldest]: [titleYearClue, extremeDecadeClue],
  [CHECK_ID.newest]: [titleYearClue, extremeDecadeClue],
  [CHECK_ID.generation]: [titleYearClue, generationDecadeClue],
  [CHECK_ID.decadeSong]: YEAR_SWIPE,
  [CHECK_ID.tenYearsLater]: YEAR_SWIPE,
  [CHECK_ID.ageAnchorLegal]: YEAR_SWIPE,
  [CHECK_ID.sameAlbum]: [siblingClue],
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// The song's own label may hold the blank word ("Time"); it is only a leak if it is the answer.
function leaksAnswer(text: string, payoff: Finding, tracks: QuizTrack[]): boolean {
  const answers = correctLabelsOf(payoff);
  const songLabels = tracks.map((track) => track.label).filter((label) => !answers.includes(label));
  const scrubbed = songLabels.reduce((rest, label) => rest.split(label).join(' '), text);

  return answers.some((answer) =>
    new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(answer)}(?![\\p{L}\\p{N}])`, 'iu').test(scrubbed),
  );
}

// A true nudge toward the payoff: narrows the options, never contains or decides the answer.
export function clueFor(
  payoff: Finding,
  tracks: QuizTrack[],
  rng: Rng,
  currentYear: number,
): Clue | null {
  const input: ClueInput = { payoff, tracks, rng, currentYear };

  for (const make of MAKERS[payoff.checkId] ?? []) {
    const clue = make(input);
    if (clue && narrows(clue, payoff) && !leaksAnswer(clue.text, payoff, tracks)) {
      return clue;
    }
  }

  return null;
}
