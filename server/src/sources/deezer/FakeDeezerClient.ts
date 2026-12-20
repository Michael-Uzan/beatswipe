import type { DeezerClient, DeezerTrack } from '../../types/deezer.types';

// Test double: canned results (or an error) per exact query; records every query.
export class FakeDeezerClient implements DeezerClient {
  readonly queries: string[] = [];
  private readonly replies: Record<string, DeezerTrack[] | Error>;

  constructor(replies: Record<string, DeezerTrack[] | Error> = {}) {
    this.replies = replies;
  }

  search(query: string): Promise<DeezerTrack[]> {
    this.queries.push(query);
    const reply = this.replies[query] ?? [];
    if (reply instanceof Error) {
      return Promise.reject(reply);
    }

    return Promise.resolve(reply);
  }
}

export function fakeDeezerTrack(overrides: Partial<DeezerTrack> = {}): DeezerTrack {
  const base: DeezerTrack = {
    deezerId: 128846783,
    title: 'Hurt',
    titleShort: 'Hurt',
    artist: 'Johnny Cash',
    album: 'American IV: The Man Comes Around',
    durationSec: 216,
    isrc: 'USDJ20200650',
    rank: 806548,
  };

  return { ...base, ...overrides };
}
