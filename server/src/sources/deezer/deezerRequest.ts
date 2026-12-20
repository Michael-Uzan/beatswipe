import { DEEZER } from '../../config/deezer.config';
import type { DeezerClientConfig } from '../../types/deezer.types';
import { fetchJson } from '../http/fetchJson';
import { deezerErrorBodySchema } from './deezer.schemas';
import { DeezerError } from './DeezerError';

export function deezerErrorCode(body: unknown): number | null {
  const parsed = deezerErrorBodySchema.safeParse(body);

  return parsed.success ? parsed.data.error.code : null;
}

// Every Deezer call: throttled, and one retry after the quota error (sent as HTTP 200).
export function createDeezerRequest(config: DeezerClientConfig, failMessage: string) {
  async function once(url: string): Promise<unknown> {
    try {
      const response = await config.throttle(() => fetchJson(url, config.http, 'Deezer'));

      return response.body;
    } catch (error) {
      throw new DeezerError(failMessage, { cause: error });
    }
  }

  return async function request(url: string): Promise<unknown> {
    const body = await once(url);
    if (deezerErrorCode(body) !== DEEZER.quotaErrorCode) {
      return body;
    }
    await config.http.sleep(DEEZER.quotaRetryDelayMs);

    return once(url);
  };
}
