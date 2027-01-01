import type { MbRecording, MbRecordingRef, MusicbrainzClient } from '../../types/musicbrainz.types';
import { mbRecordingSchema } from './musicbrainz.schemas';

interface FakeMbEntry {
  refs: MbRecordingRef[];
  recording?: unknown;
  firstAlbum?: string;
  coverCount?: number;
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
    const entry = this.entryOf(id);
    if (this.failure || !entry?.recording) {
      return Promise.reject(this.failure ?? new Error('no recording'));
    }

    return Promise.resolve(mbRecordingSchema.parse(entry.recording));
  }

  firstAlbum(recordingId: string, artist: string): Promise<string | null> {
    this.calls.push(`firstAlbum:${recordingId}:${artist}`);
    if (this.failure) {
      return Promise.reject(this.failure);
    }

    return Promise.resolve(this.entryOf(recordingId)?.firstAlbum ?? null);
  }

  coverCount(recordingId: string): Promise<number | null> {
    this.calls.push(`coverCount:${recordingId}`);
    if (this.failure) {
      return Promise.reject(this.failure);
    }

    return Promise.resolve(this.entryOf(recordingId)?.coverCount ?? null);
  }

  private entryOf(recordingId: string): FakeMbEntry | undefined {
    return Object.values(this.entries).find((item) =>
      item.refs.some((ref) => ref.id === recordingId),
    );
  }
}
