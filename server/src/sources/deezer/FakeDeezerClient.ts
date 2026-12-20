import type { DeezerClient, DeezerTrack } from '../../types/deezer.types';

type ReleaseReply = string | null | Error;

// Test double: canned results (or an error) per exact query / deezer id; records every call.
export class FakeDeezerClient implements DeezerClient {
  readonly queries: string[] = [];
  readonly trackIds: number[] = [];
  private readonly replies: Record<string, DeezerTrack[] | Error>;
  private readonly releases: Record<number, ReleaseReply>;

  constructor(
    replies: Record<string, DeezerTrack[] | Error> = {},
    releases: Record<number, ReleaseReply> = {},
  ) {
    this.replies = replies;
    this.releases = releases;
  }

  getTrack(deezerId: number): Promise<{ releaseDate: string | null }> {
    this.trackIds.push(deezerId);
    const reply = this.releases[deezerId] ?? null;
    if (reply instanceof Error) {
      return Promise.reject(reply);
    }

    return Promise.resolve({ releaseDate: reply });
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
