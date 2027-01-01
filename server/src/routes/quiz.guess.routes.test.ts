import {
  apiErrorBodySchema,
  GUESS_STATUS,
  guessResponseSchema,
  quizSummaryResponseSchema,
} from '@beatswipe/shared';
import request, { type Response } from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../app/createApp';
import { fakeAppDeps } from '../app/fakeAppDeps';
import { fakeGuessDeps } from '../guess/fakeGuessDeps';
import { fakeQuizDeps } from '../quiz/fakeQuizDeps';
import { GUESS_ZOMBIE, storedCard, storedQuiz } from '../quiz/quiz.fixtures';

const SECRETS = /zombie|cranberries|ISRC1/i;
const CLIPS = '/api/quiz/q1/cards/c1/clips';

async function guessApp() {
  const fakes = fakeGuessDeps();
  await fakes.songs.save({
    isrc: 'ISRC1',
    version: 1,
    clips: [1, 2].map((byte) => ({ startSec: byte, wav: new Uint8Array([byte]) })),
    album: null,
    albumPending: false,
    imageUrl: null,
    coverCount: null,
    factsDone: true,
    savedAt: new Date(0),
  });
  const quizDeps = fakeQuizDeps({ guess: fakes.deps });
  const cards = [storedCard('c1', GUESS_ZOMBIE), storedCard('c2')];
  quizDeps.quizzes.quizzes.set('q1', storedQuiz({ cards, tries: { c1: [] } }));
  const api = request(createApp(fakeAppDeps({ quizDeps })));
  const guess = (text: string | null, cardId = 'c1') =>
    api.post('/api/quiz/q1/guess').send({ cardId, guess: text });
  const summary = async () =>
    quizSummaryResponseSchema.parse((await api.get('/api/quiz/q1/summary')).body);

  return { api, guess, summary, quizDeps };
}

function errorCode(response: Response): string {
  return apiErrorBodySchema.parse(response.body).error.code;
}

function everythingIn(response: Response): string {
  const body: unknown = response.body;
  const content = Buffer.isBuffer(body) ? body.toString() : response.text;

  return `${JSON.stringify(response.headers)}${content}`;
}

describe('POST /api/quiz/:quizId/guess', () => {
  it('try again responses and clips do not name the song', async () => {
    const { api, guess } = await guessApp();
    const first = await guess('Linger');
    const second = await guess(null);
    const clips = [await api.get(`${CLIPS}/1`), await api.get(`${CLIPS}/2`)];

    for (const response of [first, second]) {
      expect(guessResponseSchema.parse(response.body).status).toBe(GUESS_STATUS.tryAgain);
    }
    for (const response of [first, second, ...clips]) {
      expect(response.status).toBe(200);
      expect(everythingIn(response)).not.toMatch(SECRETS);
    }
  });

  it('a guess after the card is done is a 409', async () => {
    const { guess } = await guessApp();
    const done = await guess('Zombie');
    const again = await guess('Zombie');

    expect(guessResponseSchema.parse(done.body).status).toBe(GUESS_STATUS.done);
    expect(again.status).toBe(409);
    expect(errorCode(again)).toBe('ALREADY_ANSWERED');
  });

  it('a guess on a swipe card is a 400', async () => {
    const { guess } = await guessApp();
    const response = await guess('Zombie', 'c2');

    expect(response.status).toBe(400);
    expect(errorCode(response)).toBe('WRONG_ANSWER_TYPE');
  });

  it('a blank guess is rejected without using a try', async () => {
    const { guess, quizDeps } = await guessApp();
    const response = await guess('   ');

    expect(response.status).toBe(400);
    expect(quizDeps.quizzes.quizzes.get('q1')?.tries.c1).toEqual([]);
  });

  it.each([true, 'Zombie', ['Zombie']])(
    'answer cannot grade a guess card with %j',
    async (answer) => {
      const { api, quizDeps } = await guessApp();
      const response = await api.post('/api/quiz/q1/answer').send({ cardId: 'c1', answer });

      expect(response.status).toBe(400);
      expect(errorCode(response)).toBe('WRONG_ANSWER_TYPE');
      expect(quizDeps.quizzes.quizzes.get('q1')?.answers).toEqual([]);
    },
  );

  it('answer on a finished guess card still says it is the wrong route', async () => {
    const { api, guess } = await guessApp();
    await guess('Zombie');
    const response = await api.post('/api/quiz/q1/answer').send({ cardId: 'c1', answer: true });

    expect(errorCode(response)).toBe('WRONG_ANSWER_TYPE');
  });
});

describe('GET /api/quiz/:quizId/cards/:cardId/clips/:n', () => {
  it('sends a wav the browser does not keep', async () => {
    const { api } = await guessApp();
    const response = await api.get(`${CLIPS}/1`);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('audio/wav');
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual(Buffer.from([1]));
  });

  it.each([
    [`${CLIPS}/2`, 403, 'CLIP_LOCKED'],
    [`${CLIPS}/3`, 404, 'CLIP_NOT_FOUND'],
    ['/api/quiz/q1/cards/c2/clips/1', 404, 'CLIP_NOT_FOUND'],
    ['/api/quiz/nope/cards/c1/clips/1', 404, 'QUIZ_NOT_FOUND'],
  ])('refuses %s without naming the song', async (url, status, code) => {
    const { api } = await guessApp();
    const response = await api.get(url);

    expect(response.status).toBe(status);
    expect(errorCode(response)).toBe(code);
    expect(everythingIn(response)).not.toMatch(SECRETS);
  });
});

describe('GET /api/quiz/:quizId/summary with a guess card', () => {
  it('hides the song list and the reveal while a card is open', async () => {
    const { guess, summary, api } = await guessApp();
    await guess('Linger');
    const open = await summary();
    const raw = await api.get('/api/quiz/q1/summary');

    expect(open.tracks).toBeNull();
    expect(open.cards[0]).toMatchObject({ answer: null, reveal: null });
    expect(everythingIn(raw)).not.toMatch(SECRETS);
  });

  it('gives a point, the solving try and the song list once all is answered', async () => {
    const { guess, summary, api, quizDeps } = await guessApp();
    await guess('Linger');
    await guess('Zombie');
    await api.post('/api/quiz/q1/answer').send({ cardId: 'c2', answer: false });
    const done = await summary();

    expect(done.score).toBe(1);
    expect(done.tracks).toEqual(quizDeps.quizzes.quizzes.get('q1')?.tracks);
    expect(done.cards[0]).toMatchObject({
      answer: 'Zombie',
      reveal: { correct: true, song: { solvedOnTry: 2 } },
    });
    expect(done.cards[1]?.reveal?.song).toBeNull();
  });

  it('still shows the reveal of a card the player skipped to the end', async () => {
    const { guess, summary } = await guessApp();
    await guess(null);
    await guess(null);
    await guess(null);
    const done = await summary();

    expect(done.cards[0]).toMatchObject({
      answer: null,
      reveal: { correct: false, song: { title: 'Zombie', solvedOnTry: null } },
    });
  });

  it('a quiz stored before guess cards can still be answered and summed up', async () => {
    const { api, quizDeps } = await guessApp();
    const { tries: _tries, ...old } = storedQuiz({ id: 'old' });
    quizDeps.quizzes.quizzes.set('old', old as ReturnType<typeof storedQuiz>);
    const answer = await api.post('/api/quiz/old/answer').send({ cardId: 'c1', answer: true });
    const response = await api.get('/api/quiz/old/summary');

    expect(answer.status).toBe(200);
    expect(response.status).toBe(200);
    expect(quizSummaryResponseSchema.parse(response.body).score).toBe(1);
  });
});
