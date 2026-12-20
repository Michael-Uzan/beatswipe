import { MongoClient } from 'mongodb';
import type { RedisClientType } from 'redis';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startServer } from '../app/startServer';
import { deezerSearchKey, youtubePlaylistKey } from '../cache/cacheKeys';
import { connectRedis } from '../cache/connectRedis';
import { loadEnv } from '../config/loadEnv';
import { connectMongo } from '../db/connectMongo';
import { strictQuery } from '../import/deezerQuery';
import { deezerItem, searchBody } from '../sources/deezer/deezer.fixtures';
import { playlistItemsBody, videosBody } from '../sources/youtube/youtube.fixtures';
import type { RunningServer } from '../types/server.types';

// Random names keep this run's Redis keys and Mongo db apart from dev data.
const runId = crypto.randomUUID().slice(0, 8);
const playlistId = `PLint${runId}`;
const artist = `Int Artist ${runId}`;
const title = 'Int Song';

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

// Serves YouTube and Deezer bodies by host and counts every outbound call.
function fakeFetch(calls: { count: number }): typeof fetch {
  return (input) => {
    calls.count += 1;
    const url = new URL(input instanceof Request ? input.url : input.toString());
    if (url.hostname === 'api.deezer.com') {
      return Promise.resolve(
        jsonResponse(searchBody([deezerItem({ artist, title, duration: 210 })])),
      );
    }
    if (url.pathname.endsWith('/playlistItems')) {
      return Promise.resolve(jsonResponse(playlistItemsBody(['int1'])));
    }

    return Promise.resolve(
      jsonResponse(
        videosBody([{ id: 'int1', title: `${artist} - ${title}`, duration: 'PT3M30S' }]),
      ),
    );
  };
}

describe('playlist import against real mongo and redis', () => {
  const calls = { count: 0 };
  const baseEnv = loadEnv(process.env);
  const mongoUrl = new URL(baseEnv.mongoUrl);
  mongoUrl.pathname = `/beatswipe_int_${runId}`;
  let server: RunningServer;
  let redis: RedisClientType;

  beforeAll(async () => {
    const env = { ...baseEnv, mongoUrl: mongoUrl.toString(), port: 0 };
    server = await startServer({ env, fetch: fakeFetch(calls), connectMongo, connectRedis });
    redis = await connectRedis(baseEnv.redisUrl);
  });

  afterAll(async () => {
    await server.close();
    await redis.del([
      youtubePlaylistKey(playlistId),
      deezerSearchKey(strictQuery({ artist, title, durationSec: 0 })),
    ]);
    await redis.close();
    const mongo = await MongoClient.connect(mongoUrl.toString());
    await mongo.db().dropDatabase();
    await mongo.close();
  });

  it('imports against real mongo and redis, then serves the second import from cache', async () => {
    const api = request(`http://localhost:${server.port}`);
    const url = `https://www.youtube.com/playlist?list=${playlistId}`;
    const first = await api.post('/api/playlists/import').send({ url });
    const callsAfterFirst = calls.count;
    const second = await api.post('/api/playlists/import').send({ url });

    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ summary: { videos: 1, matched: 1 } });
    expect(callsAfterFirst).toBe(3);
    expect(calls.count).toBe(callsAfterFirst);
    expect(second.body).toMatchObject({
      playlistId: (first.body as { playlistId: string }).playlistId,
    });
  });
});
