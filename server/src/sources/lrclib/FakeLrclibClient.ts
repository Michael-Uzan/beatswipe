import type { LrclibClient, LrclibLyrics, LyricsQuery } from '../../types/lrclib.types';

// Test double: canned lyrics per "artist|title" (and by id), or an Error for every call.
export class FakeLrclibClient implements LrclibClient {
  readonly calls: string[] = [];
  private readonly replies: Record<string, LrclibLyrics>;
  private readonly failure: Error | null;

  constructor(replies: Record<string, LrclibLyrics> = {}, failure: Error | null = null) {
    this.replies = replies;
    this.failure = failure;
  }

  find(wanted: LyricsQuery): Promise<LrclibLyrics | null> {
    const key = `${wanted.artist}|${wanted.title}`;
    this.calls.push(key);
    if (this.failure) {
      return Promise.reject(this.failure);
    }

    return Promise.resolve(this.replies[key] ?? null);
  }

  getById(id: number): Promise<LrclibLyrics | null> {
    this.calls.push(`id:${id}`);
    const found = Object.values(this.replies).find((lyrics) => lyrics.id === id);

    return Promise.resolve(found ?? null);
  }
}
