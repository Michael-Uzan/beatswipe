import type { QuizSummaryResponse } from '@beatswipe/shared';

import type { QuizAnswerEntry, StoredQuiz } from '../types/quiz.types';

// Longest run of correct answers in card order; an unanswered card ends a run.
function longestRun(results: boolean[]): number {
  let best = 0;
  let current = 0;
  for (const correct of results) {
    current = correct ? current + 1 : 0;
    best = Math.max(best, current);
  }

  return best;
}

export function summarizeQuiz(quiz: StoredQuiz): QuizSummaryResponse {
  const byCard = new Map<string, QuizAnswerEntry>(
    quiz.answers.map((entry) => [entry.cardId, entry]),
  );
  const cards = quiz.cards.map((stored) => {
    const entry = byCard.get(stored.card.id);
    const reveal = entry ? { correct: entry.correct, ...stored.reveal } : null;

    return { card: stored.card, answer: entry?.answer ?? null, reveal };
  });
  const results = quiz.cards.map((stored) => byCard.get(stored.card.id)?.correct ?? false);
  const summary: QuizSummaryResponse = {
    quizId: quiz.id,
    score: results.filter(Boolean).length,
    total: quiz.cards.length,
    bestStreak: longestRun(results),
    cards,
  };

  return summary;
}
