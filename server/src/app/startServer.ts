import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import type { MongoClient } from 'mongodb';
import type { RedisClientType } from 'redis';

import { HEALTH } from '../config/health.config';
import { NODE_ENV } from '../consts/env.consts';
import { SERVICE_NAME } from '../consts/health.consts';
import type { HealthCheck, ServiceName } from '../types/health.types';
import type { RunningServer, StartDeps } from '../types/server.types';
import { createRedisStore } from '../cache/createRedisStore';
import { CACHE } from '../config/cache.config';
import { loadAnchors } from '../config/anchors/loadAnchors';
import { loadPlaces } from '../config/places/loadPlaces';
import { createQuizStore } from '../db/createQuizStore';
import { ensureIndexes } from '../db/ensureIndexes';
import { buildComparisons } from '../places/buildComparisons';
import { sleep } from '../utils/async.utils';
import { redactUrl } from '../utils/redactUrl.utils';
import { buildEnrichDeps } from './buildEnrichDeps';
import { buildGuessDeps } from './buildGuessDeps';
import { buildImportDeps } from './buildImportDeps';
import { createApp } from './createApp';

async function connectOrExplain<T>(service: ServiceName, url: string, connect: () => Promise<T>) {
  try {
    return await connect();
  } catch (error) {
    throw new Error(`Could not connect to ${service} at ${redactUrl(url)}`, { cause: error });
  }
}

function listen(server: Server, port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, () => {
      server.off('error', reject);
      resolve((server.address() as AddressInfo).port);
    });
  });
}

function closeHttp(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);

        return;
      }
      resolve();
    });
  });
}

function buildServices(deps: StartDeps, mongo: MongoClient, redis: RedisClientType) {
  const http = { fetch: deps.fetch, sleep };
  const store = createRedisStore(redis, { timeoutMs: CACHE.redisTimeoutMs });
  const db = mongo.db();
  const importDeps = buildImportDeps({ http, db, store, youtubeApiKey: deps.env.youtubeApiKey });
  const enrichDeps = buildEnrichDeps({
    http,
    tracks: importDeps.tracks,
    playlists: importDeps.playlists,
    store,
    deezer: importDeps.deezer,
    getsongbpmApiKey: deps.env.getsongbpmApiKey,
  });

  const quizDeps = {
    enrich: enrichDeps,
    quizzes: createQuizStore(db),
    guess: buildGuessDeps({ db, fetch: deps.fetch, enrich: enrichDeps }),
    anchors: loadAnchors(),
    comparisons: buildComparisons(loadPlaces()),
    newSeed: () => randomUUID(),
    currentYear: () => new Date().getFullYear(),
  };

  return { importDeps, enrichDeps, quizDeps };
}

export async function startServer(deps: StartDeps): Promise<RunningServer> {
  const { env } = deps;
  const mongo = await connectOrExplain(SERVICE_NAME.mongo, env.mongoUrl, () =>
    deps.connectMongo(env.mongoUrl),
  );
  const redis = await connectOrExplain(SERVICE_NAME.redis, env.redisUrl, () =>
    deps.connectRedis(env.redisUrl),
  ).catch(async (error: unknown) => {
    await mongo.close();
    throw error;
  });

  const healthChecks: HealthCheck[] = [
    {
      name: SERVICE_NAME.mongo,
      ping: async () => {
        await mongo.db().command({ ping: 1 });
      },
    },
    {
      name: SERVICE_NAME.redis,
      ping: async () => {
        await redis.ping();
      },
    },
  ];
  await ensureIndexes(mongo.db()).catch(async (error: unknown) => {
    await Promise.all([mongo.close(), redis.close()]);
    throw error;
  });
  const app = createApp({
    healthChecks,
    pingTimeoutMs: HEALTH.pingTimeoutMs,
    ...buildServices(deps, mongo, redis),
    debugRoutes: env.nodeEnv !== NODE_ENV.production,
  });
  const server = createServer(app);
  const port = await listen(server, env.port).catch(async (error: unknown) => {
    await Promise.all([mongo.close(), redis.close()]);
    throw error;
  });

  async function close(): Promise<void> {
    await closeHttp(server);
    await Promise.all([mongo.close(), redis.close()]);
  }

  return { close, port };
}
