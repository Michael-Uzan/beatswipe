import type { HttpDeps, Throttle } from './http.types';

export interface GsbSong {
  id: string;
  title: string;
  artist: string;
  tempo: number | null;
  keyOf: string | null;
}

export interface GetsongbpmClient {
  search: (artist: string, title: string) => Promise<GsbSong[]>;
}

export interface GetsongbpmClientConfig {
  apiKey: string;
  http: HttpDeps;
  throttle: Throttle;
}
