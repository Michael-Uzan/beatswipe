import { USER_AGENT } from '../../src/config/userAgent.config';
import { HTTP_STATUS } from '../../src/consts/http.consts';
import { fetchJson } from '../../src/sources/http/fetchJson';
import type { JsonResponse, Throttle } from '../../src/types/http.types';
import { PLACES_FETCH } from './placesFetch.config';
import type { FetchClient } from './places.types';

// A body that is not JSON means a slow or "slow down" reply: fetchJson reads it as null.
function isWorthRetrying(reply: JsonResponse): boolean {
  return reply.status === HTTP_STATUS.tooManyRequests || reply.body === null;
}

export function requestJson(
  url: string,
  client: FetchClient,
  throttle: Throttle,
  label: string,
): Promise<JsonResponse> {
  const options = {
    headers: { 'user-agent': USER_AGENT },
    timeoutMs: PLACES_FETCH.timeoutMs,
    retryDelaysMs: PLACES_FETCH.retryDelaysMs,
    retryWhen: isWorthRetrying,
  };

  return throttle(() => fetchJson(url, client.http, label, options));
}
