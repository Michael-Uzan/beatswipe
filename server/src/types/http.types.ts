export interface HttpDeps {
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}

export interface JsonResponse {
  status: number;
  body: unknown;
}

export type Throttle = <T>(task: () => Promise<T>) => Promise<T>;

export interface ThrottleConfig {
  minIntervalMs: number;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
}

export interface RequestOptions {
  headers?: Record<string, string>;
  // Per attempt; defaults to SOURCES.timeoutMs.
  timeoutMs?: number;
  // One delay per retry; defaults to SOURCES' single retry.
  retryDelaysMs?: readonly number[];
  // Extra retry check, for APIs that signal "slow down" without a 5xx.
  retryWhen?: (reply: JsonResponse) => boolean;
}
