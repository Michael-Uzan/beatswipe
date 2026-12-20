import type { ZodType } from 'zod';

export interface KeyValueStore {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string, ttlSec: number) => Promise<void>;
}

export interface ReadThroughOptions<T> {
  store: KeyValueStore;
  key: string;
  schema: ZodType<T>;
  ttlSec: (value: T) => number;
  load: () => Promise<T>;
}
