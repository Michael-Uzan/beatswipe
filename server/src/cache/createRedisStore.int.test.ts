import type { RedisClientType } from 'redis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { CACHE } from '../config/cache.config';
import { loadEnv } from '../config/loadEnv';
import { connectRedis } from './connectRedis';
import { createRedisStore } from './createRedisStore';

const key = `test:${crypto.randomUUID()}`;

describe('createRedisStore against real redis', () => {
  let redis: RedisClientType;

  beforeAll(async () => {
    redis = await connectRedis(loadEnv(process.env).redisUrl);
  });

  afterAll(async () => {
    await redis.del(key);
    await redis.close();
  });

  it('set then get returns the value and the key has a ttl', async () => {
    const store = createRedisStore(redis, { timeoutMs: CACHE.redisTimeoutMs });

    await store.set(key, 'hello', 60);

    expect(await store.get(key)).toBe('hello');
    expect(await redis.ttl(key)).toBeGreaterThan(0);
  });
});
