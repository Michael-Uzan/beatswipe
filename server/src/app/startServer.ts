import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { HEALTH } from '../config/health.config';
import { SERVICE_NAME } from '../consts/health.consts';
import type { HealthCheck, ServiceName } from '../types/health.types';
import type { RunningServer, StartDeps } from '../types/server.types';
import { createYoutubeClient } from '../sources/youtube/createYoutubeClient';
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
  const youtube = createYoutubeClient({
    apiKey: env.youtubeApiKey,
    http: { fetch: deps.fetch, sleep },
  });
  const app = createApp({ healthChecks, pingTimeoutMs: HEALTH.pingTimeoutMs, youtube });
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
