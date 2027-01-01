import type { DeezerClient, DeezerMedia, DeezerTrack } from '../../types/deezer.types';

type ReleaseReply = string | null | Error;

// Test double: canned results (or an error) per exact query / deezer id; records every call.
export class FakeDeezerClient implements DeezerClient {
  readonly queries: string[] = [];
  readonly trackIds: number[] = [];
  readonly mediaIds: number[] = [];
  private readonly replies: Record<string, DeezerTrack[] | Error>;
  private readonly releases: Record<number, ReleaseReply>;
  private readonly media: Record<number, DeezerMedia | Error>;

  constructor(
    replies: Record<string, DeezerTrack[] | Error> = {},
    releases: Record<number, ReleaseReply> = {},
    media: Record<number, DeezerMedia | Error> = {},
  ) {
    this.replies = replies;
    this.releases = releases;
    this.media = media;
  }

  getTrack(deezerId: number): Promise<{ releaseDate: string | null }> {
    this.trackIds.push(deezerId);
    const reply = this.releases[deezerId] ?? null;
    if (reply instanceof Error) {
      return Promise.reject(reply);
    }

    return Promise.resolve({ releaseDate: reply });
  }

  getMedia(deezerId: number): Promise<DeezerMedia> {
    this.mediaIds.push(deezerId);
    const reply = this.media[deezerId] ?? new Error('no media');

    return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply);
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

export function fakeDeezerMedia(overrides: Partial<DeezerMedia> = {}): DeezerMedia {
  const base: DeezerMedia = {
    previewUrl: 'https://preview.test/a.mp3',
    albumTitle: 'American IV: The Man Comes Around',
    albumArtist: 'Johnny Cash',
    albumType: 'album',
    coverUrl: 'https://img.test/cover.jpg',
    artistImageUrl: 'https://img.test/artist.jpg',
  };

  return { ...base, ...overrides };
}
