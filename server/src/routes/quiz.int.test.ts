import {
  CARD_FORMAT,
  generateQuizResponseSchema,
  quizSummaryResponseSchema,
  revealSchema,
} from '@beatswipe/shared';
import { MongoClient } from 'mongodb';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startServer } from '../app/startServer';
import { connectRedis } from '../cache/connectRedis';
import { GUESS } from '../config/guess.config';
import { loadEnv } from '../config/loadEnv';
import { SOURCE_STATUS } from '../consts/enrich.consts';
import { connectMongo } from '../db/connectMongo';
import { createGuessSongStore } from '../db/createGuessSongStore';
import { createMongoStores } from '../db/createMongoStores';
import { quizPlaylist, releaseDateOf } from '../quiz/generateQuiz.fixtures';
import type { RunningServer } from '../types/server.types';

const runId = crypto.randomUUID().slice(0, 8);

// Every source is already cached in Mongo, so a quiz needs no outside call.
function noFetch(input: string | URL | Request): Promise<Response> {
  const url = input instanceof Request ? input.url : input.toString();

  return Promise.reject(new Error(`unexpected fetch ${url}`));
}

// A song already cut and saved, so guessing it needs no preview.
async function seedGuessSongs(mongoUrl: string): Promise<void> {
  const client = await MongoClient.connect(mongoUrl);
  const songs = createGuessSongStore(client.db());
  for (const { isrc } of quizPlaylist(10).records) {
    await songs.save({
      isrc,
      version: GUESS.recordVersion,
      clips: [],
      album: null,
      albumPending: false,
      imageUrl: null,
      coverCount: null,
      factsDone: true,
      savedAt: new Date(),
    });
  }
  await client.close();
}

async function seedPlaylist(mongoUrl: string): Promise<string> {
  const client = await MongoClient.connect(mongoUrl);
  const { playlists, tracks } = createMongoStores(client.db());
  const { playlist, records } = quizPlaylist(10, `PLquiz${runId}`);
  await tracks.upsertMany(records);
  const at = new Date();
  const notFound = { status: SOURCE_STATUS.notFound, at };
  for (const [index, record] of records.entries()) {
    const releaseDate = releaseDateOf(index + 1);
    const deezerRelease = { status: SOURCE_STATUS.found, at, data: { releaseDate } };
    await tracks.saveEnrichment(record.isrc, { source: 'deezerRelease', result: deezerRelease });
    const musicbrainz = {
      status: SOURCE_STATUS.found,
      at,
      data: {
        recordingId: `r${index}`,
        firstReleaseDate: releaseDate,
        writers: [],
        producers: [],
        isCover: false,
        basedOn: [],
      },
    };
    await tracks.saveEnrichment(record.isrc, { source: 'musicbrainz', result: musicbrainz });
    for (const source of ['wikipedia', 'lyrics'] as const) {
      await tracks.saveEnrichment(record.isrc, { source, result: notFound });
    }
  }
  const stored = await playlists.upsert(playlist);
  await client.close();

  return stored.id;
}

describe('quiz routes against real mongo and redis', () => {
  const baseEnv = loadEnv(process.env);
  const mongoUrl = new URL(baseEnv.mongoUrl);
  mongoUrl.pathname = `/beatswipe_int_${runId}`;
  let server: RunningServer;

  beforeAll(async () => {
    const env = { ...baseEnv, mongoUrl: mongoUrl.toString(), port: 0, getsongbpmApiKey: null };
    server = await startServer({ env, fetch: noFetch, connectMongo, connectRedis });
  });

  afterAll(async () => {
    await server.close();
    const mongo = await MongoClient.connect(mongoUrl.toString());
    await mongo.db().dropDatabase();
    await mongo.close();
  });

  it('generate, answer all 10, summary shows the score', async () => {
    const playlistId = await seedPlaylist(mongoUrl.toString());
    const api = request(`http://localhost:${server.port}`);
    const generated = await api.post('/api/quiz/generate').send({ playlistId });
    expect(generated.status).toBe(200);
    const { quizId, cards } = generateQuizResponseSchema.parse(generated.body);
    expect(cards).toHaveLength(10);

    // The test reads the answers from Mongo the way only the server can.
    const client = await MongoClient.connect(mongoUrl.toString());
    const stored = await createMongoStores(client.db()).quizzes.findById(quizId);
    await client.close();
    const reveals = [];
    for (const card of stored?.cards ?? []) {
      const answer = card.reveal.correctAnswer;
      const response = await api
        .post(`/api/quiz/${quizId}/answer`)
        .send({ cardId: card.card.id, answer });
      reveals.push(revealSchema.parse(response.body));
    }
    const summary = await api.get(`/api/quiz/${quizId}/summary`);
    const body = quizSummaryResponseSchema.parse(summary.body);

    expect(reveals.every((reveal) => reveal.correct)).toBe(true);
    expect(body).toMatchObject({ quizId, score: 10, total: 10, bestStreak: 10 });
  });

  it('puts a saved guess song in the quiz', async () => {
    const url = mongoUrl.toString();
    const playlistId = await seedPlaylist(url);
    await seedGuessSongs(url);
    const api = request(`http://localhost:${server.port}`);
    const generated = await api.post('/api/quiz/generate').send({ playlistId });
    const { cards } = generateQuizResponseSchema.parse(generated.body);

    expect(cards.filter((card) => card.format === CARD_FORMAT.guess)).toHaveLength(1);
  });
});
