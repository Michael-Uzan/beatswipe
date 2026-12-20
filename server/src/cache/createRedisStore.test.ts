import type { RedisClientType } from 'redis';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRedisStore } from './createRedisStore';

function hangingRedis(): RedisClientType {
  const never = () => new Promise<never>(() => undefined);

  return { get: never, set: never } as unknown as RedisClientType;
}

describe('createRedisStore', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('a hung redis get gives up after the timeout', async () => {
    vi.useFakeTimers();
    const store = createRedisStore(hangingRedis(), { timeoutMs: 500 });
    const read = expect(store.get('k')).rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(500);

    await read;
  });

  it('a hung redis set gives up after the timeout', async () => {
    vi.useFakeTimers();
    const store = createRedisStore(hangingRedis(), { timeoutMs: 500 });
    const write = expect(store.set('k', 'v', 60)).rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(500);

    await write;
  });
});
