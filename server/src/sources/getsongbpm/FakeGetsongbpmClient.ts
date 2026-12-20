import type { GetsongbpmClient, GsbSong } from '../../types/getsongbpm.types';

// Test double: canned songs per "artist|title", or an Error for every call.
export class FakeGetsongbpmClient implements GetsongbpmClient {
  readonly calls: string[] = [];
  private readonly replies: Record<string, GsbSong[]>;
  private readonly failure: Error | null;

  constructor(replies: Record<string, GsbSong[]> = {}, failure: Error | null = null) {
    this.replies = replies;
    this.failure = failure;
  }

  search(artist: string, title: string): Promise<GsbSong[]> {
    const key = `${artist}|${title}`;
    this.calls.push(key);
    if (this.failure) {
      return Promise.reject(this.failure);
    }

    return Promise.resolve(this.replies[key] ?? []);
  }
}
