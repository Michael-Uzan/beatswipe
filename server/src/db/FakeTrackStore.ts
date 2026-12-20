import type { EnrichmentPatch } from '../types/enrich.types';
import type { TrackRecord, TrackStore } from '../types/store.types';

// Test double: tracks keyed by ISRC, like the Mongo _id. Upserts keep enrichment, like $set.
export class FakeTrackStore implements TrackStore {
  readonly records = new Map<string, TrackRecord>();

  upsertMany(tracks: TrackRecord[]): Promise<void> {
    for (const track of tracks) {
      const existing = this.records.get(track.isrc);
      this.records.set(track.isrc, { ...existing, ...track });
    }

    return Promise.resolve();
  }

  findMany(isrcs: string[]): Promise<TrackRecord[]> {
    const found = isrcs.flatMap((isrc) => {
      const record = this.records.get(isrc);

      return record ? [record] : [];
    });

    return Promise.resolve(found);
  }

  saveEnrichment(isrc: string, patch: EnrichmentPatch): Promise<void> {
    const record = this.records.get(isrc);
    if (!record) {
      return Promise.resolve();
    }
    const updated =
      'releaseYear' in patch
        ? { ...record, releaseYear: patch.releaseYear }
        : { ...record, enrichment: { ...record.enrichment, [patch.source]: patch.result } };
    this.records.set(isrc, updated);

    return Promise.resolve();
  }
}
