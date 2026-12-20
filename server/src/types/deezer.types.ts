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

export interface DeezerClient {
  search: (query: string) => Promise<DeezerTrack[]>;
  getTrack: (deezerId: number) => Promise<{ releaseDate: string | null }>;
}

export interface DeezerClientConfig {
  http: HttpDeps;
  throttle: Throttle;
}
