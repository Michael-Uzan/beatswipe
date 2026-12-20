import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import type { MongoClient } from 'mongodb';
import type { RedisClientType } from 'redis';

import { HEALTH } from '../config/health.config';
import { SERVICE_NAME } from '../consts/health.consts';
import type { HealthCheck, ServiceName } from '../types/health.types';
import type { RunningServer, StartDeps } from '../types/server.types';
import { createRedisStore } from '../cache/createRedisStore';
import { DEEZER } from '../config/deezer.config';
import { createMongoStores } from '../db/createMongoStores';
import { ensureIndexes } from '../db/ensureIndexes';
import { createDeezerClient } from '../sources/deezer/createDeezerClient';
import { withDeezerCache } from '../sources/deezer/withDeezerCache';
import { createThrottle } from '../sources/http/createThrottle';
import { createYoutubeClient } from '../sources/youtube/createYoutubeClient';
import { withYoutubeCache } from '../sources/youtube/withYoutubeCache';
import type { ImportDeps } from '../types/import.types';
import { sleep } from '../utils/async.utils';
import { redactUrl } from '../utils/redactUrl.utils';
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

function buildImportDeps(deps: StartDeps, mongo: MongoClient, redis: RedisClientType): ImportDeps {
  const http = { fetch: deps.fetch, sleep };
  const store = createRedisStore(redis);
  const stores = createMongoStores(mongo.db());
  const throttle = createThrottle({
    minIntervalMs: DEEZER.minIntervalMs,
    now: () => Date.now(),
    sleep,
  });
  const youtube = createYoutubeClient({ apiKey: deps.env.youtubeApiKey, http });
  const deezer = createDeezerClient({ http, throttle });

  return {
    youtube: withYoutubeCache(youtube, store),
    deezer: withDeezerCache(deezer, store),
    playlists: stores.playlists,
    tracks: stores.tracks,
    now: () => new Date(),
  };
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
    importDeps: buildImportDeps(deps, mongo, redis),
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
