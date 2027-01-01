import {
  apiErrorBodySchema,
  CARD_FORMAT,
  generateQuizResponseSchema,
  quizSummaryResponseSchema,
  revealSchema,
} from '@beatswipe/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../app/createApp';
import { fakeAppDeps } from '../app/fakeAppDeps';
import { fakeEnrichDeps } from '../enrich/fakeEnrichDeps';
import { FakeDeezerClient } from '../sources/deezer/FakeDeezerClient';
import { fakeQuizDeps } from '../quiz/fakeQuizDeps';
import { guessFakesFor, quizPlaylist, releaseDateOf } from '../quiz/generateQuiz.fixtures';
import { MULTI_AC, SINGLE_B, storedCard, storedQuiz } from '../quiz/quiz.fixtures';

const ANSWER_KEYS = new Set(['truth', 'correct', 'reveal', 'correctId', 'correctIds']);

function answerKeysIn(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap(answerKeysIn);
  }
  if (typeof value !== 'object' || value === null) {
    return [];
  }

  return Object.entries(value).flatMap(([key, inner]) => [
    ...(ANSWER_KEYS.has(key) ? [key] : []),
    ...answerKeysIn(inner),
  ]);
}

// Titles that are no part of each other, so a search for one can't match another.
const TITLES = [
  'Amber',
  'Bridges',
  'Candle',
  'Drifter',
  'Embers',
  'Falcon',
  'Glacier',
  'Harbor',
  'Ivory',
  'Juniper',
  'Kingdom',
  'Lantern',
];

async function playlistApp(matched: number) {
  const source = quizPlaylist(matched);
  const { playlist } = source;
  const records = source.records.map((record, index) => {
    const title = TITLES[index] ?? record.title;

    return { ...record, title, titleShort: title };
  });
  const releases = Object.fromEntries(
    records.map((record, index) => [record.deezerId, releaseDateOf(index + 1)]),
  );
  const enrich = fakeEnrichDeps({ deezer: new FakeDeezerClient({}, releases) });
  await enrich.tracks.upsertMany(records);
  const stored = await enrich.playlists.upsert(playlist);
  const quizDeps = fakeQuizDeps({ enrich, guess: guessFakesFor(records).deps });
  const app = createApp(fakeAppDeps({ enrichDeps: enrich, quizDeps }));

  return { app, playlistId: stored.id, quizDeps, records };
}

function storedQuizApp() {
  const quizDeps = fakeQuizDeps();
  const quiz = storedQuiz({
    id: 'q1',
    cards: [storedCard('c1'), storedCard('c2', SINGLE_B), storedCard('c3', MULTI_AC)],
  });
  quizDeps.quizzes.quizzes.set(quiz.id, quiz);
  const app = createApp(fakeAppDeps({ quizDeps }));

  return { app };
}

function errorCode(body: unknown): string {
  return apiErrorBodySchema.parse(body).error.code;
}

describe('POST /api/quiz/generate', () => {
  it('generate response contains no answers', async () => {
    const { app, playlistId, quizDeps } = await playlistApp(10);
    const response = await request(app).post('/api/quiz/generate').send({ playlistId });

    expect(response.status).toBe(200);
    const body = generateQuizResponseSchema.parse(response.body);
    expect(body.cards).toHaveLength(10);
    expect(answerKeysIn(response.body)).toEqual([]);
    expect(quizDeps.quizzes.quizzes.get(body.quizId)?.cards).toHaveLength(10);
  });

  it('generate response does not give the guess songs away', async () => {
    const { app, playlistId, quizDeps, records } = await playlistApp(12);
    const response = await request(app).post('/api/quiz/generate').send({ playlistId });
    const { quizId, cards } = generateQuizResponseSchema.parse(response.body);
    const guessed = (quizDeps.quizzes.quizzes.get(quizId)?.cards ?? []).flatMap((stored) => {
      const { answer } = stored;
      const record = records.find((item) => 'isrc' in answer && item.isrc === answer.isrc);

      return record ? [{ record, card: stored.card }] : [];
    });

    expect(response.body).not.toHaveProperty('tracks');
    expect(cards).toHaveLength(10);
    expect(guessed).toHaveLength(3);
    for (const { record, card } of guessed) {
      expect(response.text).not.toContain(record.title);
      expect(response.text).not.toContain(record.isrc);
      expect(response.text).not.toContain(String(record.deezerId));
      expect(JSON.stringify(card)).not.toContain(record.artist);
    }
  });

  it('9 matched tracks is a 422 listing the unmatched videos', async () => {
    const { app, playlistId, quizDeps } = await playlistApp(9);
    const response = await request(app).post('/api/quiz/generate').send({ playlistId });
    const { error } = apiErrorBodySchema.parse(response.body);

    expect(response.status).toBe(422);
    expect(error.code).toBe('NOT_ENOUGH_TRACKS');
    expect(error.details).toEqual({
      matched: 9,
      needed: 10,
      unmatched: [
        {
          position: 10,
          videoId: 'vid10',
          rawTitle: 'Nobody - Lost 10',
          status: 'unmatched',
        },
      ],
    });
    expect(quizDeps.quizzes.quizzes.size).toBe(0);
  });

  it('an unknown playlist is a 404', async () => {
    const { app } = await playlistApp(10);
    const response = await request(app).post('/api/quiz/generate').send({ playlistId: 'nope' });

    expect(response.status).toBe(404);
    expect(errorCode(response.body)).toBe('PLAYLIST_NOT_FOUND');
  });

  it('a missing playlistId is a 400', async () => {
    const { app } = await playlistApp(10);
    const response = await request(app).post('/api/quiz/generate').send({});

    expect(response.status).toBe(400);
    expect(errorCode(response.body)).toBe('VALIDATION');
  });
});

describe('POST /api/quiz/:quizId/answer', () => {
  it('a right answer is graded with its reveal', async () => {
    const { app } = storedQuizApp();
    const response = await request(app)
      .post('/api/quiz/q1/answer')
      .send({ cardId: 'c2', answer: 'b' });

    expect(response.status).toBe(200);
    expect(revealSchema.parse(response.body)).toMatchObject({ correct: true, correctAnswer: 'b' });
  });

  it('answering twice is a 409', async () => {
    const { app } = storedQuizApp();
    await request(app).post('/api/quiz/q1/answer').send({ cardId: 'c1', answer: true });
    const second = await request(app)
      .post('/api/quiz/q1/answer')
      .send({ cardId: 'c1', answer: false });

    expect(second.status).toBe(409);
    expect(errorCode(second.body)).toBe('ALREADY_ANSWERED');
  });

  it('an unknown card is a 404', async () => {
    const { app } = storedQuizApp();
    const response = await request(app)
      .post('/api/quiz/q1/answer')
      .send({ cardId: 'c99', answer: true });

    expect(response.status).toBe(404);
    expect(errorCode(response.body)).toBe('CARD_NOT_FOUND');
  });

  it('an unknown quiz is a 404', async () => {
    const { app } = storedQuizApp();
    const response = await request(app)
      .post('/api/quiz/expired/answer')
      .send({ cardId: 'c1', answer: true });

    expect(response.status).toBe(404);
    expect(errorCode(response.body)).toBe('QUIZ_NOT_FOUND');
  });

  it('a boolean on a multi card is a 400', async () => {
    const { app } = storedQuizApp();
    const response = await request(app)
      .post('/api/quiz/q1/answer')
      .send({ cardId: 'c3', answer: true });

    expect(response.status).toBe(400);
    expect(errorCode(response.body)).toBe('WRONG_ANSWER_TYPE');
  });

  it('a wrong-type answer does not use up the card', async () => {
    const { app } = storedQuizApp();
    await request(app).post('/api/quiz/q1/answer').send({ cardId: 'c3', answer: true });
    const retry = await request(app)
      .post('/api/quiz/q1/answer')
      .send({ cardId: 'c3', answer: ['a', 'c'] });

    expect(retry.status).toBe(200);
    expect(revealSchema.parse(retry.body).correct).toBe(true);
  });
});

describe('GET /api/quiz/:quizId/summary', () => {
  it('counts only answered cards toward the score', async () => {
    const { app } = storedQuizApp();
    await request(app).post('/api/quiz/q1/answer').send({ cardId: 'c1', answer: true });
    const response = await request(app).get('/api/quiz/q1/summary');
    const body = quizSummaryResponseSchema.parse(response.body);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ score: 1, total: 3, bestStreak: 1 });
    expect(body.cards[2]?.card.format).toBe(CARD_FORMAT.multi);
  });

  it('an unknown quiz summary is a 404', async () => {
    const { app } = storedQuizApp();
    const response = await request(app).get('/api/quiz/nope/summary');

    expect(response.status).toBe(404);
    expect(errorCode(response.body)).toBe('QUIZ_NOT_FOUND');
  });
});
