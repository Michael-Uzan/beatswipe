import { describe, expect, it } from 'vitest';

import { storedQuiz } from '../quiz/quiz.fixtures';
import { FakeQuizStore } from './FakeQuizStore';

function newQuiz(playlistId: string, day: number) {
  const { id: _id, ...quiz } = storedQuiz({
    playlistId,
    createdAt: new Date(Date.UTC(2026, 11, day)),
  });

  return quiz;
}

describe('FakeQuizStore', () => {
  it('a card is answered once', async () => {
    const store = new FakeQuizStore();
    const { id } = await store.create(newQuiz('pl1', 1));
    const entry = { cardId: 'c1', answer: true, correct: true };

    expect(await store.recordAnswer(id, entry)).toBe(true);
    expect(await store.recordAnswer(id, entry)).toBe(false);
    expect((await store.findById(id))?.answers).toEqual([entry]);
  });

  it('recent history is newest first, of that playlist only', async () => {
    const store = new FakeQuizStore();
    await store.create(newQuiz('pl1', 1));
    await store.create({ ...newQuiz('pl1', 3), cards: [] });
    await store.create(newQuiz('pl2', 4));
    const history = await store.recentHistory('pl1', 7);

    expect(history.recent).toHaveLength(2);
    expect(history.recent[0]?.fingerprints).toEqual([]);
    expect(history.recent[1]?.fingerprints).toHaveLength(5);
  });
});
