import { SOURCES } from '../../config/sources.config';
import { HTTP_STATUS } from '../../consts/http.consts';
import type { HttpDeps, JsonResponse } from '../../types/http.types';

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function attempt(url: string, deps: HttpDeps): Promise<JsonResponse> {
  const response = await deps.fetch(url, { signal: AbortSignal.timeout(SOURCES.timeoutMs) });
  const body = await readJson(response);

  return { status: response.status, body };
}

function isRetryable(result: JsonResponse): boolean {
  return result.status >= HTTP_STATUS.internalServerError;
}

// The error message never includes the url: source urls can carry api keys.
export async function fetchJson(url: string, deps: HttpDeps, label: string): Promise<JsonResponse> {
  let lastError: unknown = null;
  for (let i = 0; i <= SOURCES.retries; i++) {
    if (i > 0) {
      await deps.sleep(SOURCES.retryDelayMs);
    }
    try {
      const result = await attempt(url, deps);
      if (!isRetryable(result)) {
        return result;
      }
      lastError = new Error(`status ${result.status}`);
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(`${label} failed`, { cause: lastError });
}
