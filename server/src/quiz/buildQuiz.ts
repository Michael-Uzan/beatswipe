import { ANCHOR_CHECKS } from '../templates/anchors/anchorChecks';
import { SONG_CHECKS } from '../templates/checks/allChecks';
import { labelTracks } from '../templates/labelTracks';
import { pickCards } from '../templates/pick/pickCards';
import { renderCards } from '../templates/render/renderCard';
import type { BuildQuizContext, BuiltQuiz } from '../types/quiz.types';
import type { CheckContext, QuizTrack } from '../types/templates.types';
import { createRng } from '../utils/random.utils';

const ALL_CHECKS = [...SONG_CHECKS, ...ANCHOR_CHECKS];

// Same tracks + same seed + same history = same quiz.
export function buildQuiz(tracks: QuizTrack[], ctx: BuildQuizContext): BuiltQuiz {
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
  const cards = renderCards(items, { tracks: labelled, rng, anchors: ctx.anchors });

  return { cards, partial };
}
