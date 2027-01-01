import type { HttpDeps, Throttle } from './http.types';

export interface DeezerTrack {
  deezerId: number;
  title: string;
  titleShort: string;
  artist: string;
  album: string;
  durationSec: number;
  isrc: string;
  rank: number;
}

export interface DeezerMedia {
  previewUrl: string | null;
  albumTitle: string;
  albumArtist: string;
  albumType: string; // 'album' | 'single' | …
  coverUrl: string | null;
  artistImageUrl: string | null;
}

export interface DeezerClient {
  search: (query: string) => Promise<DeezerTrack[]>;
  getTrack: (deezerId: number) => Promise<{ releaseDate: string | null }>;
  // The preview link expires: never cache or store the result.
  getMedia: (deezerId: number) => Promise<DeezerMedia>;
}

export interface DeezerClientConfig {
  http: HttpDeps;
  throttle: Throttle;
}
