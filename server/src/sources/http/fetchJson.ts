import { SOURCES } from '../../config/sources.config';
import { HTTP_STATUS } from '../../consts/http.consts';
import type { HttpDeps, JsonResponse, RequestOptions } from '../../types/http.types';

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function attempt(
  url: string,
  deps: HttpDeps,
  options: RequestOptions,
): Promise<JsonResponse> {
  const signal = AbortSignal.timeout(options.timeoutMs ?? SOURCES.timeoutMs);
  const init: RequestInit = options.headers ? { signal, headers: options.headers } : { signal };
  const response = await deps.fetch(url, init);
  const body = await readJson(response);

  return { status: response.status, body };
}

function isRetryable(result: JsonResponse, options: RequestOptions): boolean {
  const serverError = result.status >= HTTP_STATUS.internalServerError;

  return serverError || (options.retryWhen?.(result) ?? false);
}

// The error message never includes the url: source urls can carry api keys.
export async function fetchJson(
  url: string,
  deps: HttpDeps,
  label: string,
  options: RequestOptions = {},
): Promise<JsonResponse> {
  const delays = options.retryDelaysMs ?? [SOURCES.retryDelayMs];
  let lastError: unknown = null;
  for (let i = 0; i <= delays.length; i++) {
    const delay = delays[i - 1];
    if (delay !== undefined) {
      await deps.sleep(delay);
    }
    try {
      const result = await attempt(url, deps, options);
      if (!isRetryable(result, options)) {
        return result;
      }
      lastError = Object.assign(new Error(`status ${result.status}`), {
        name: 'HttpStatusError',
        code: result.status,
      });
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(`${label} failed`, { cause: lastError });
}
