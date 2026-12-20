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
