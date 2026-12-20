import type { HttpDeps, Throttle } from './http.types';

export interface LrclibLyrics {
  id: number;
  instrumental: boolean;
  plainLyrics: string | null;
}

export interface LyricsQuery {
  artist: string;
  title: string;
  album: string;
  durationSec: number;
}

export interface LrclibClient {
  find: (wanted: LyricsQuery) => Promise<LrclibLyrics | null>;
  getById: (id: number) => Promise<LrclibLyrics | null>;
}

export interface LrclibClientConfig {
  http: HttpDeps;
  throttle: Throttle;
}
