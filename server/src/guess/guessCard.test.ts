import { API_ERROR_CODE, GUESS_STATUS } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { FakeQuizStore } from '../db/FakeQuizStore';
import { GUESS_ZOMBIE, storedCard, storedQuiz } from '../quiz/quiz.fixtures';
import { guessCard } from './guessCard';

function guessQuizzes(): FakeQuizStore {
  const quizzes = new FakeQuizStore();
  const cards = [storedCard('c1', GUESS_ZOMBIE), storedCard('c2')];
  quizzes.quizzes.set('q1', storedQuiz({ cards, tries: { c1: [] } }));

  return quizzes;
}

function guess(quizzes: FakeQuizStore, text: string | null, cardId = 'c1') {
  return guessCard('q1', { cardId, guess: text }, quizzes);
}

describe('guessCard', () => {
  it('does not give the letters or the second clip before the third try', async () => {
    const quizzes = guessQuizzes();

    await expect(guess(quizzes, 'Linger')).resolves.toEqual({
      status: GUESS_STATUS.tryAgain,
      clue: { triesLeft: 2, blanks: '______', clip: 1 },
    });
    await expect(guess(quizzes, 'Dreams')).resolves.toEqual({
      status: GUESS_STATUS.tryAgain,
      clue: { triesLeft: 1, blanks: 'z____e', clip: 2 },
    });
    await expect(guess(quizzes, 'Salvation')).resolves.toMatchObject({
      status: GUESS_STATUS.done,
      reveal: { correct: false, song: { title: 'Zombie', solvedOnTry: null } },
    });
  });

  it('writes the answer with the third wrong try, not before', async () => {
    const quizzes = guessQuizzes();
    await guess(quizzes, 'Linger');
    await guess(quizzes, 'Dreams');

    expect(quizzes.quizzes.get('q1')?.answers).toEqual([]);
    await guess(quizzes, 'Salvation');
    expect(quizzes.quizzes.get('q1')?.answers).toEqual([
      { cardId: 'c1', answer: 'Salvation', correct: false },
    ]);
  });

  it('finishes the card on a right second try and says which try it was', async () => {
    const quizzes = guessQuizzes();
    await guess(quizzes, 'Linger');

    await expect(guess(quizzes, 'zombie!')).resolves.toMatchObject({
      status: GUESS_STATUS.done,
      reveal: { correct: true, correctAnswer: 'Zombie', song: { solvedOnTry: 2 } },
    });
    expect(quizzes.quizzes.get('q1')?.answers).toEqual([
      { cardId: 'c1', answer: 'zombie!', correct: true },
    ]);
  });

  it.each([
    ['the first try', []],
    ['the second try', ['Linger']],
  ])(
    'a skip on %s goes straight to the second clip, not the same one again',
    async (_n, before) => {
      const quizzes = guessQuizzes();
      for (const text of before) {
        await guess(quizzes, text);
      }

      await expect(guess(quizzes, null)).resolves.toEqual({
        status: GUESS_STATUS.tryAgain,
        clue: { triesLeft: 1, blanks: 'z____e', clip: 2 },
      });
      expect(quizzes.quizzes.get('q1')?.tries.c1).toHaveLength(2);
    },
  );

  it('a right guess after a skip counts as the third try', async () => {
    const quizzes = guessQuizzes();
    await guess(quizzes, null);

    await expect(guess(quizzes, 'Zombie')).resolves.toMatchObject({
      reveal: { correct: true, song: { solvedOnTry: 3 } },
    });
  });

  it('does not let a double click on skip give the card up', async () => {
    const quizzes = guessQuizzes();
    const results = await Promise.allSettled([guess(quizzes, null), guess(quizzes, null)]);

    expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected']);
    expect(quizzes.quizzes.get('q1')?.answers).toEqual([]);
  });

  it('a skip on the second clip ends the card and is stored as no answer', async () => {
    const quizzes = guessQuizzes();
    await guess(quizzes, null);

    await expect(guess(quizzes, null)).resolves.toMatchObject({ status: GUESS_STATUS.done });
    expect(quizzes.quizzes.get('q1')?.answers).toEqual([
      { cardId: 'c1', answer: null, correct: false },
    ]);
  });

  it('takes no further guess once the card is done', async () => {
    const quizzes = guessQuizzes();
    await guess(quizzes, 'Zombie');

    await expect(guess(quizzes, 'Zombie')).rejects.toMatchObject({
      code: API_ERROR_CODE.alreadyAnswered,
      status: 409,
    });
    expect(quizzes.quizzes.get('q1')?.tries.c1).toHaveLength(1);
  });

  it('does not let two requests at once share one try', async () => {
    const quizzes = guessQuizzes();
    const results = await Promise.allSettled([guess(quizzes, 'Linger'), guess(quizzes, 'Dreams')]);

    expect(results[1]).toMatchObject({
      status: 'rejected',
      reason: {
        code: API_ERROR_CODE.tryConflict,
        status: 409,
        message: 'That try was already sent',
      },
    });
    expect(quizzes.quizzes.get('q1')?.tries.c1).toHaveLength(1);
  });

  it('refuses a card that is not a guess card', async () => {
    await expect(guess(guessQuizzes(), 'Zombie', 'c2')).rejects.toMatchObject({
      code: API_ERROR_CODE.wrongAnswerType,
      status: 400,
    });
  });

  it('refuses a card that is not in the quiz', async () => {
    await expect(guess(guessQuizzes(), 'Zombie', 'c9')).rejects.toMatchObject({
      code: API_ERROR_CODE.cardNotFound,
    });
  });
});
