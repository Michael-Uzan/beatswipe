import { quizSummaryResponseSchema } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { storedQuiz } from './quiz.fixtures';
import { summarizeQuiz } from './summarizeQuiz';

function answered(cardId: string, correct: boolean) {
  return { cardId, answer: correct, correct };
}

describe('summarizeQuiz', () => {
  it('best streak counts the longest run, not the last', () => {
    const quiz = storedQuiz({
      answers: [
        answered('c1', true),
        answered('c2', true),
        answered('c3', true),
        answered('c4', false),
        answered('c5', true),
      ],
    });
    const summary = summarizeQuiz(quiz);

    expect(summary.bestStreak).toBe(3);
    expect(summary.score).toBe(4);
    expect(summary.total).toBe(5);
  });

  it('answers recorded out of order still count in card order', () => {
    const quiz = storedQuiz({
      answers: [answered('c3', true), answered('c1', true), answered('c2', true)],
    });

    expect(summarizeQuiz(quiz).bestStreak).toBe(3);
  });

  it('an unanswered card breaks the streak and has no reveal', () => {
    const quiz = storedQuiz({
      answers: [answered('c1', true), answered('c3', true), answered('c4', true)],
    });
    const summary = summarizeQuiz(quiz);

    expect(summary.bestStreak).toBe(2);
    expect(summary.cards[1]).toEqual({ card: quiz.cards[1]?.card, answer: null, reveal: null });
    expect(summary.cards[0]?.reveal?.correct).toBe(true);
  });

  it('matches the shared summary schema', () => {
    const summary = summarizeQuiz(storedQuiz({ answers: [answered('c1', false)] }));

    expect(quizSummaryResponseSchema.safeParse(summary).success).toBe(true);
    expect(summary.quizId).toBe('q1');
  });
});
