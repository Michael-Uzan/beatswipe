import { TEMPLATES } from '../config/templates.config';
import { cardNamesHidden, findingNamesHidden, hiddenSongsOf } from '../guess/hideSongs';
import { placeGuessCards } from '../guess/placeGuessCards';
import { ANCHOR_CHECKS } from '../templates/anchors/anchorChecks';
import { SONG_CHECKS } from '../templates/checks/allChecks';
import { factsOf } from '../templates/factsOf';
import { labelTracks } from '../templates/labelTracks';
import { pickCards } from '../templates/pick/pickCards';
import { renderCards } from '../templates/render/renderCard';
import type { ArrangedItem } from '../types/arrange.types';
import type { PreparedGuess } from '../types/guess.types';
import type { BuildQuizContext, BuiltQuiz } from '../types/quiz.types';
import type { CardMix, CheckContext, QuizTrack } from '../types/templates.types';
import { createRng } from '../utils/random.utils';
import { arrangeQuizDetailed } from './arrange/arrangeQuiz';
import { numberCards } from './numberCards';

const ALL_CHECKS = [...SONG_CHECKS, ...ANCHOR_CHECKS];

export interface DetailedQuiz {
  arranged: ArrangedItem[];
  partial: boolean;
}

function arrangeWith(
  labelled: QuizTrack[],
  ctx: BuildQuizContext,
  guesses: PreparedGuess[],
  mix: CardMix,
): ArrangedItem[] {
  const rng = createRng(ctx.seed);
  const hidden = hiddenSongsOf(guesses);
  const checkContext: CheckContext = {
    tracks: labelled,
    currentYear: ctx.currentYear,
    rng,
    anchors: ctx.anchors,
  };
  // Checks see every song, so "the oldest here" stays true; cards naming a hidden one go after.
  const findings = ALL_CHECKS.flatMap((check) => check(checkContext)).filter(
    (finding) =>
      !findingNamesHidden(finding, hidden) && !cardNamesHidden(finding, labelled, hidden),
  );
  const { picked } = pickCards(findings, ctx.history, rng, mix);
  const items = picked.map((finding, index) => ({ finding, id: `c${index + 1}` }));
  const rendered = renderCards(items, { tracks: labelled, rng, anchors: ctx.anchors });
  const arrangeItems = rendered.map((stored, index) => {
    const finding = picked[index] ?? null;

    return { stored, finding, facts: finding ? factsOf(finding) : [] };
  });
  const arranged = arrangeQuizDetailed(arrangeItems, {
    tracks: labelled,
    anchors: ctx.anchors,
    comparisons: ctx.comparisons,
    playlistLengthsSec: ctx.playlistLengthsSec,
    currentYear: ctx.currentYear,
    rng,
    hidden,
  });

  return placeGuessCards(arranged, guesses, rng);
}

// Same tracks + same seed + same history + same guesses = same quiz.
// Takes the most guess cards that still give a full quiz, else whatever gives the most cards.
export function buildQuizDetailed(tracks: QuizTrack[], ctx: BuildQuizContext): DetailedQuiz {
  const labelled = labelTracks(tracks);
  const mixes = TEMPLATES.cardMixes.slice(0, ctx.guesses.length + 1);
  const attempts = mixes.map((mix, count) => ({ mix, guesses: ctx.guesses.slice(0, count) }));
  let arranged: ArrangedItem[] = [];
  for (const { mix, guesses } of attempts.reverse()) {
    const attempt = arrangeWith(labelled, ctx, guesses, mix);
    arranged = attempt.length > arranged.length ? attempt : arranged;
    if (arranged.length >= TEMPLATES.cardsPerQuiz) {
      break;
    }
  }
  const partial = arranged.length < TEMPLATES.cardsPerQuiz;

  return { arranged, partial };
}

export function buildQuiz(tracks: QuizTrack[], ctx: BuildQuizContext): BuiltQuiz {
  const { arranged, partial } = buildQuizDetailed(tracks, ctx);

  return { cards: numberCards(arranged.map(({ stored }) => stored)), partial };
}
