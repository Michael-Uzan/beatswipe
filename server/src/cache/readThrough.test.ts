import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { FakeKeyValueStore } from './FakeKeyValueStore';
import { readThrough } from './readThrough';

const schema = z.object({ name: z.string() });

function counter(value: { name: string }) {
  const calls = { count: 0 };
  const load = () => {
    calls.count += 1;

    return Promise.resolve(value);
  };

  return { calls, load };
}

describe('readThrough', () => {
  it('second read is served from the store', async () => {
    const store = new FakeKeyValueStore();
    const { calls, load } = counter({ name: 'hurt' });
    const options = { store, key: 'k', schema, ttlSec: () => 60, load };

    await readThrough(options);
    const second = await readThrough(options);

    expect(second).toEqual({ name: 'hurt' });
    expect(calls.count).toBe(1);
  });

  it('writes with the ttl chosen from the value', async () => {
    const store = new FakeKeyValueStore();
    const { load } = counter({ name: 'long' });
    const ttlSec = (value: { name: string }) => value.name.length * 10;

    await readThrough({ store, key: 'k', schema, ttlSec, load });

    expect(store.ttls.get('k')).toBe(40);
  });

  it('does not cache a failed load', async () => {
    const store = new FakeKeyValueStore();
    const load = () => Promise.reject(new Error('upstream down'));

    await expect(readThrough({ store, key: 'k', schema, ttlSec: () => 60, load })).rejects.toThrow(
      'upstream down',
    );
    expect(await store.get('k')).toBeNull();
  });

  it('still loads when the store is down', async () => {
    const store = new FakeKeyValueStore();
    store.failing = true;
    const { load } = counter({ name: 'hurt' });

    await expect(readThrough({ store, key: 'k', schema, ttlSec: () => 60, load })).resolves.toEqual(
      { name: 'hurt' },
    );
  });

  it('reloads when the cached value no longer fits the schema', async () => {
    const store = new FakeKeyValueStore();
    await store.set('k', JSON.stringify({ title: 'old shape' }), 60);
    const { calls, load } = counter({ name: 'new' });

    const result = await readThrough({ store, key: 'k', schema, ttlSec: () => 60, load });

    expect(result).toEqual({ name: 'new' });
    expect(calls.count).toBe(1);
  });
});
