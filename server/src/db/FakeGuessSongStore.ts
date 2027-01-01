import type { GuessSongRecord, GuessSongStore } from '../types/guess.types';

// Test double: copies in and out, so a caller can't change a saved record by holding on to it.
export class FakeGuessSongStore implements GuessSongStore {
  readonly records = new Map<string, GuessSongRecord>();

  find(isrc: string): Promise<GuessSongRecord | null> {
    const record = this.records.get(isrc);

    return Promise.resolve(record ? structuredClone(record) : null);
  }

  save(record: GuessSongRecord): Promise<void> {
    this.records.set(record.isrc, structuredClone(record));

    return Promise.resolve();
  }
}
