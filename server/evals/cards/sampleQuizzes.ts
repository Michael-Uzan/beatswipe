import { TEMPLATES } from '../../src/config/templates.config';
import { buildQuizDetailed } from '../../src/quiz/buildQuiz';
import type { Anchor } from '../../src/types/anchor.types';
import type { Comparison } from '../../src/types/place.types';
import { CARDS_EVAL } from './cards.config';
import type { SamplePlaylist } from './cards.types';
import { formatQuiz } from './formatQuiz';

// count cards = count / cardsPerQuiz quizzes, rotating over the playlists; each quiz has its own
// seed and an empty history, like a first play.
export function sampleQuizzes(
  playlists: SamplePlaylist[],
  count: number,
  anchors: Anchor[],
  comparisons: Comparison[],
  currentYear: number,
): string[] {
  const quizCount = Math.ceil(count / TEMPLATES.cardsPerQuiz);

  return Array.from({ length: quizCount }, (_, index) => {
    const playlist = playlists[index % playlists.length];
    const tracks = playlist?.tracks ?? [];
    const playlistLengthsSec = playlist?.lengthsSec ?? [];
    const seed = `${CARDS_EVAL.seedPrefix}-${index + 1}`;
    const history = { recent: [] };
    const ctx = {
      currentYear,
      seed,
      anchors,
      history,
      comparisons,
      playlistLengthsSec,
      guesses: [],
    };
    const quiz = buildQuizDetailed(tracks, ctx);

    return formatQuiz(quiz, anchors, `Quiz ${index + 1} (${seed})`);
  });
}
