import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { describe, expect, it } from 'vitest';

import type { connectMongo } from '../db/connectMongo';
import type { connectRedis } from '../cache/connectRedis';
import type { Env } from '../types/env.types';
import { startServer } from './startServer';

const env: Env = {
  nodeEnv: 'test',
  port: 0,
  mongoUrl: 'mongodb://admin:hunter2@db:27017/x',
  redisUrl: 'redis://cache:6379',
  youtubeApiKey: 'test-key',
  getsongbpmApiKey: null,
};

function unusedFetch(): Promise<Response> {
  return Promise.reject(new Error('no network in unit tests'));
}

const refusal = new Error('connect ECONNREFUSED');

function refuseConnection(): Promise<never> {
  return Promise.reject(refusal);
}

class FakeMongo {
  closed = false;

  db() {
    return {
      command: () => Promise.resolve({ ok: 1 }),
      collection: () => ({ createIndex: () => Promise.resolve('index') }),
    };
  }

  close(): Promise<void> {
    this.closed = true;

    return Promise.resolve();
  }
}

class FakeRedis {
  closed = false;

  ping(): Promise<string> {
    return Promise.resolve('PONG');
  }

  close(): Promise<void> {
    this.closed = true;

    return Promise.resolve();
  }
}

function connectTo<T>(client: T) {
  return () => Promise.resolve(client);
}

function listenOnFreePort(): Promise<Server> {
  const blocker = createServer();

  return new Promise((resolve) => {
    blocker.listen(0, () => {
      resolve(blocker);
    });
  });
}

describe('startServer', () => {
  it('names the service and a redacted url when mongo is down', async () => {
    const deps = {
      env,
      fetch: unusedFetch,
      connectMongo: refuseConnection as typeof connectMongo,
      connectRedis: refuseConnection as typeof connectRedis,
    };
    const startup = startServer(deps);

    await expect(startup).rejects.toThrow('Could not connect to mongo at mongodb://***@db:27017/x');
    await expect(startup).rejects.not.toThrow('hunter2');
  });

  it('keeps the connect failure as the cause', async () => {
    const deps = {
      env,
      fetch: unusedFetch,
      connectMongo: refuseConnection as typeof connectMongo,
      connectRedis: refuseConnection as typeof connectRedis,
    };
    const error: unknown = await startServer(deps).catch((caught: unknown) => caught);

    expect((error as Error).cause).toBe(refusal);
  });

  it('names redis and closes mongo when redis is down', async () => {
    const mongo = new FakeMongo();
    const deps = {
      env,
      fetch: unusedFetch,
      connectMongo: connectTo(mongo) as unknown as typeof connectMongo,
      connectRedis: refuseConnection as typeof connectRedis,
    };

    await expect(startServer(deps)).rejects.toThrow(
      'Could not connect to redis at redis://cache:6379',
    );
    expect(mongo.closed).toBe(true);
  });

  it('closes both clients when the port is taken', async () => {
    const blocker = await listenOnFreePort();
    const mongo = new FakeMongo();
    const redis = new FakeRedis();
    const deps = {
      env: { ...env, port: (blocker.address() as AddressInfo).port },
      fetch: unusedFetch,
      connectMongo: connectTo(mongo) as unknown as typeof connectMongo,
      connectRedis: connectTo(redis) as unknown as typeof connectRedis,
    };
    try {
      await expect(startServer(deps)).rejects.toMatchObject({ code: 'EADDRINUSE' });
      expect(mongo.closed).toBe(true);
      expect(redis.closed).toBe(true);
    } finally {
      blocker.close();
    }
  });
});
