import { TEMPLATES } from '../../src/config/templates.config';
import { buildQuizDetailed } from '../../src/quiz/buildQuiz';
import type { Anchor } from '../../src/types/anchor.types';
import type { QuizTrack } from '../../src/types/templates.types';
import { CARDS_EVAL } from './cards.config';
import { formatQuiz } from './formatQuiz';

// count cards = count / cardsPerQuiz quizzes, rotating over the playlists; each quiz has its own
// seed and an empty history, like a first play.
export function sampleQuizzes(
  playlists: QuizTrack[][],
  count: number,
  anchors: Anchor[],
  currentYear: number,
): string[] {
  const quizCount = Math.ceil(count / TEMPLATES.cardsPerQuiz);

  return Array.from({ length: quizCount }, (_, index) => {
    const tracks = playlists[index % playlists.length] ?? [];
    const seed = `${CARDS_EVAL.seedPrefix}-${index + 1}`;
    const quiz = buildQuizDetailed(tracks, { currentYear, seed, anchors, history: { recent: [] } });

    return formatQuiz(quiz, anchors, `Quiz ${index + 1} (${seed})`);
  });
}
