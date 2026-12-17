export interface HttpDeps {
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}

export interface JsonResponse {
  status: number;
  body: unknown;
}
