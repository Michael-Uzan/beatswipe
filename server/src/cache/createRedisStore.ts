import type { RedisClientType } from 'redis';

import type { KeyValueStore } from '../types/cache.types';
import { withTimeout } from '../utils/async.utils';

// A hung Redis must not hang the request: callers treat a rejection as a cache miss.
export function createRedisStore(
  redis: RedisClientType,
  options: { timeoutMs: number },
): KeyValueStore {
  return {
    get: (key) => withTimeout(redis.get(key), options.timeoutMs, 'redis get'),
    set: async (key, value, ttlSec) => {
      const write = redis.set(key, value, { expiration: { type: 'EX', value: ttlSec } });
      await withTimeout(write, options.timeoutMs, 'redis set');
    },
  };
}
