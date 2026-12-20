import type { KeyValueStore } from '../types/cache.types';

// Test double: in-memory store; `failing` makes every call reject like a downed Redis.
export class FakeKeyValueStore implements KeyValueStore {
  failing = false;
  readonly ttls = new Map<string, number>();
  private readonly values = new Map<string, string>();

  get(key: string): Promise<string | null> {
    if (this.failing) {
      return Promise.reject(new Error('store down'));
    }

    return Promise.resolve(this.values.get(key) ?? null);
  }

  set(key: string, value: string, ttlSec: number): Promise<void> {
    if (this.failing) {
      return Promise.reject(new Error('store down'));
    }
    this.values.set(key, value);
    this.ttls.set(key, ttlSec);

    return Promise.resolve();
  }
}
