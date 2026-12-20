import type { MbRecording, MbRecordingRef, MusicbrainzClient } from '../../types/musicbrainz.types';
import { mbRecordingSchema } from './musicbrainz.schemas';

interface FakeMbEntry {
  refs: MbRecordingRef[];
  recording?: unknown;
}

// Test double: canned refs + recording body per isrc, or an Error for the whole source.
export class FakeMusicbrainzClient implements MusicbrainzClient {
  readonly calls: string[] = [];
  private readonly entries: Record<string, FakeMbEntry>;
  private readonly failure: Error | null;

  constructor(entries: Record<string, FakeMbEntry> = {}, failure: Error | null = null) {
    this.entries = entries;
    this.failure = failure;
  }

  lookupIsrc(isrc: string): Promise<MbRecordingRef[]> {
    this.calls.push(`isrc:${isrc}`);
    if (this.failure) {
      return Promise.reject(this.failure);
    }

    return Promise.resolve(this.entries[isrc]?.refs ?? []);
  }

  getRecording(id: string): Promise<MbRecording> {
    this.calls.push(`recording:${id}`);
    const entry = Object.values(this.entries).find((item) =>
      item.refs.some((ref) => ref.id === id),
    );
    if (this.failure || !entry?.recording) {
      return Promise.reject(this.failure ?? new Error('no recording'));
    }

    return Promise.resolve(mbRecordingSchema.parse(entry.recording));
  }
}
