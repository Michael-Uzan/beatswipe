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
};

function refuseConnection(): Promise<never> {
  return Promise.reject(new Error('connect ECONNREFUSED'));
}

describe('startServer', () => {
  it('names the service and a redacted url when mongo is down', async () => {
    const deps = {
      env,
      connectMongo: refuseConnection as typeof connectMongo,
      connectRedis: refuseConnection as typeof connectRedis,
    };
    const startup = startServer(deps);

    await expect(startup).rejects.toThrow('Could not connect to mongo at mongodb://***@db:27017/x');
    await expect(startup).rejects.not.toThrow('hunter2');
  });
});
