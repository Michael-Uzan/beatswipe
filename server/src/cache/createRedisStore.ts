import type { RedisClientType } from 'redis';

import type { KeyValueStore } from '../types/cache.types';

export function createRedisStore(redis: RedisClientType): KeyValueStore {
  return {
    get: (key) => redis.get(key),
    set: async (key, value, ttlSec) => {
      await redis.set(key, value, { expiration: { type: 'EX', value: ttlSec } });
    },
  };
}
