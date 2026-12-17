import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { connectRedis } from '../cache/connectRedis';
import { loadEnv } from '../config/loadEnv';
import { connectMongo } from '../db/connectMongo';
import type { RunningServer } from '../types/server.types';
import { startServer } from './startServer';

describe('health against real services', () => {
  let server: RunningServer;

  beforeAll(async () => {
    const env = { ...loadEnv(process.env), port: 0 };
    server = await startServer({ env, fetch: globalThis.fetch, connectMongo, connectRedis });
  });

  afterAll(async () => {
    await server.close();
  });

  it('real mongo and redis report up', async () => {
    const response = await request(`http://localhost:${server.port}`).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', services: { mongo: 'up', redis: 'up' } });
  });
});
