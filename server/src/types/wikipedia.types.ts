import type { HttpDeps, Throttle } from './http.types';

export interface WikiPage {
  index: number;
  title: string;
  url: string;
  extract: string;
  isDisambiguation: boolean;
}

export interface WikipediaClient {
  search: (query: string) => Promise<WikiPage[]>;
}

export interface WikipediaClientConfig {
  http: HttpDeps;
  throttle: Throttle;
}
