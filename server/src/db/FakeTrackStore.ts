import type { TrackRecord, TrackStore } from '../types/store.types';

// Test double: tracks keyed by ISRC, like the Mongo _id.
export class FakeTrackStore implements TrackStore {
  readonly records = new Map<string, TrackRecord>();

  upsertMany(tracks: TrackRecord[]): Promise<void> {
    for (const track of tracks) {
      this.records.set(track.isrc, track);
    }

    return Promise.resolve();
  }
}
