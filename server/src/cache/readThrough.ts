import type { ZodType } from 'zod';

import type { KeyValueStore, ReadThroughOptions } from '../types/cache.types';

// A store failure or an outdated cached shape is just a miss: the cache never breaks a request.
async function readCached<T>(store: KeyValueStore, key: string, schema: ZodType<T>) {
  try {
    const raw = await store.get(key);
    if (raw === null) {
      return null;
    }
    const parsed = schema.safeParse(JSON.parse(raw));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function readThrough<T>(options: ReadThroughOptions<T>): Promise<T> {
  const { store, key, schema } = options;
  const cached = await readCached(store, key, schema);
  if (cached !== null) {
    return cached;
  }
  const value = await options.load();
  await store.set(key, JSON.stringify(value), options.ttlSec(value)).catch(() => undefined);

  return value;
}
