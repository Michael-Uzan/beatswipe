import { ANCHOR_CHECKS } from '../templates/anchors/anchorChecks';
import { SONG_CHECKS } from '../templates/checks/allChecks';
import { factsOf } from '../templates/factsOf';
import { labelTracks } from '../templates/labelTracks';
import { pickCards } from '../templates/pick/pickCards';
import { renderCards } from '../templates/render/renderCard';
import type { ArrangedItem } from '../types/arrange.types';
import type { BuildQuizContext, BuiltQuiz } from '../types/quiz.types';
import type { CheckContext, QuizTrack } from '../types/templates.types';
import { createRng } from '../utils/random.utils';
import { arrangeQuizDetailed } from './arrange/arrangeQuiz';
import { numberCards } from './numberCards';

const ALL_CHECKS = [...SONG_CHECKS, ...ANCHOR_CHECKS];

export interface DetailedQuiz {
  arranged: ArrangedItem[];
  partial: boolean;
}

// Same tracks + same seed + same history = same quiz.
export function buildQuizDetailed(tracks: QuizTrack[], ctx: BuildQuizContext): DetailedQuiz {
  const labelled = labelTracks(tracks);
  const rng = createRng(ctx.seed);
  const checkContext: CheckContext = {
    tracks: labelled,
    currentYear: ctx.currentYear,
    rng,
    anchors: ctx.anchors,
  };
  const findings = ALL_CHECKS.flatMap((check) => check(checkContext));
  const { picked, partial } = pickCards(findings, ctx.history, rng);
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
  });

  return { arranged, partial };
}

export function buildQuiz(tracks: QuizTrack[], ctx: BuildQuizContext): BuiltQuiz {
  const { arranged, partial } = buildQuizDetailed(tracks, ctx);

  return { cards: numberCards(arranged.map(({ stored }) => stored)), partial };
}
