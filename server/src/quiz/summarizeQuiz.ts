import { CARD_FORMAT, type QuizSummaryResponse, type Reveal } from '@beatswipe/shared';

import { guessReveal } from '../guess/guessReveal';
import type { QuizAnswerEntry, StoredQuiz } from '../types/quiz.types';
import type { StoredCard } from '../types/templates.types';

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

function revealOf(quiz: StoredQuiz, stored: StoredCard, entry: QuizAnswerEntry): Reveal {
  // Only guess cards may read tries: quizzes stored before them have none.
  if (stored.answer.format === CARD_FORMAT.guess) {
    return guessReveal(stored, quiz.tries[stored.card.id] ?? []);
  }
  const reveal: Reveal = { correct: entry.correct, ...stored.reveal, song: null };

  return reveal;
}

export function summarizeQuiz(quiz: StoredQuiz): QuizSummaryResponse {
  const byCard = new Map<string, QuizAnswerEntry>(
    quiz.answers.map((entry) => [entry.cardId, entry]),
  );
  const cards = quiz.cards.map((stored) => {
    const entry = byCard.get(stored.card.id);
    const reveal = entry ? revealOf(quiz, stored, entry) : null;

    return { card: stored.card, answer: entry?.answer ?? null, reveal };
  });
  const results = quiz.cards.map((stored) => byCard.get(stored.card.id)?.correct ?? false);
  // The song list names the guess songs, so it waits for the last card.
  const allAnswered = quiz.cards.every((stored) => byCard.has(stored.card.id));
  const tracks = allAnswered ? quiz.tracks : null;
  const summary: QuizSummaryResponse = {
    quizId: quiz.id,
    score: results.filter(Boolean).length,
    total: quiz.cards.length,
    bestStreak: longestRun(results),
    cards,
    tracks,
  };

  return summary;
}
