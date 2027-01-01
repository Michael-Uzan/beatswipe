import { type Db, MongoClient } from 'mongodb';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { loadEnv } from '../config/loadEnv';
import { storedCard, storedQuiz } from '../quiz/quiz.fixtures';
import type { NewQuiz } from '../types/quiz.types';
import { createMongoStores } from './createMongoStores';
import { ensureIndexes } from './ensureIndexes';

function newQuiz(playlistId: string, minute: number): NewQuiz {
  const { id: _id, ...quiz } = storedQuiz({
    playlistId,
    createdAt: new Date(Date.UTC(2026, 11, 27, 10, minute)),
    cards: [storedCard(`m${minute}`)],
  });

  return quiz;
}

describe('quiz store against real mongo', () => {
  let client: MongoClient;
  let db: Db;

  beforeAll(async () => {
    client = await MongoClient.connect(loadEnv(process.env).mongoUrl);
    db = client.db(`beatswipe_int_${crypto.randomUUID().slice(0, 8)}`);
    await ensureIndexes(db);
  });

  afterAll(async () => {
    await db.dropDatabase();
    await client.close();
  });

  it('a stored quiz reads back the same', async () => {
    const { quizzes } = createMongoStores(db);
    const created = await quizzes.create(newQuiz('pl-read', 0));

    expect(await quizzes.findById(created.id)).toEqual(created);
    await expect(quizzes.findById('not-an-id')).resolves.toBeNull();
  });

  it('a card can be answered once even with two requests at once', async () => {
    const { quizzes } = createMongoStores(db);
    const { id } = await quizzes.create(newQuiz('pl-race', 0));
    const entry = { cardId: 'm0', answer: true, correct: true };
    const results = await Promise.all([
      quizzes.recordAnswer(id, entry),
      quizzes.recordAnswer(id, { ...entry, answer: false, correct: false }),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
    expect((await quizzes.findById(id))?.answers).toHaveLength(1);
    expect(await quizzes.recordAnswer(id, { ...entry, cardId: 'other' })).toBe(true);
  });

  it('one of two parallel tries counts, and the final one writes the answer', async () => {
    const { quizzes } = createMongoStores(db);
    const { id } = await quizzes.create({ ...newQuiz('pl-try', 0), tries: { m0: [] } });
    const entry = { guess: 'Linger', correct: false };
    const results = await Promise.all([
      quizzes.recordTry(id, 'm0', 0, [entry], null),
      quizzes.recordTry(id, 'm0', 0, [{ ...entry, guess: 'Dreams' }], null),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
    expect((await quizzes.findById(id))?.tries.m0).toHaveLength(1);

    const final = { cardId: 'm0', answer: null, correct: false };
    const skip = { guess: null, correct: false };
    expect(await quizzes.recordTry(id, 'm0', 1, [skip], final)).toBe(true);
    expect(await quizzes.recordTry(id, 'm0', 2, [skip], null)).toBe(false);
    const stored = await quizzes.findById(id);
    expect(stored?.tries.m0).toHaveLength(2);
    expect(stored?.answers).toEqual([final]);
  });

  it('a skip that uses up two tries stores two entries, not one nested list', async () => {
    const { quizzes } = createMongoStores(db);
    const { id } = await quizzes.create({ ...newQuiz('pl-skip', 0), tries: { m0: [] } });
    const skip = { guess: null, correct: false };

    expect(await quizzes.recordTry(id, 'm0', 0, [skip, skip], null)).toBe(true);
    expect((await quizzes.findById(id))?.tries.m0).toEqual([skip, skip]);
    expect(await quizzes.recordTry(id, 'm0', 2, [skip], null)).toBe(true);
  });

  it('recent history returns the newest 7 quizzes of that playlist only', async () => {
    const { quizzes } = createMongoStores(db);
    for (let minute = 1; minute <= 9; minute++) {
      await quizzes.create(newQuiz('pl-history', minute));
    }
    await quizzes.create(newQuiz('pl-other', 30));
    const history = await quizzes.recentHistory('pl-history', 7);
    const firstFingerprints = history.recent.map((quiz) => quiz.fingerprints[0]);

    expect(firstFingerprints).toEqual(
      [9, 8, 7, 6, 5, 4, 3].map((minute) => `check-m${minute}|ISRC1|-`),
    );
  });

  it('quizzes expire after the TTL and history reads by playlist + date', async () => {
    const indexes = await db.collection('quizzes').indexes();
    const ttl = indexes.find((index) => index.key.createdAt === 1);

    expect(ttl?.expireAfterSeconds).toBe(7 * 86_400);
    expect(indexes.some((index) => index.key.playlistId === 1 && index.key.createdAt === -1)).toBe(
      true,
    );
  });
});
