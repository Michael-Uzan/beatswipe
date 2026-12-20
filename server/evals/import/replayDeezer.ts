import { HTTP_STATUS } from '../../src/consts/http.consts';

export interface DeezerReplay {
  fetch: typeof fetch;
  missing: string[];
}

// Serves recorded /search bodies by `q`; an unrecorded query answers 503 and is listed in `missing`.
export function replayDeezer(searches: Record<string, unknown>): DeezerReplay {
  const missing: string[] = [];

  function replayFetch(input: string | URL | Request): Promise<Response> {
    const href = input instanceof Request ? input.url : input.toString();
    const query = new URL(href).searchParams.get('q') ?? '';
    if (Object.hasOwn(searches, query)) {
      return Promise.resolve(
        new Response(JSON.stringify(searches[query]), { status: HTTP_STATUS.ok }),
      );
    }
    if (!missing.includes(query)) {
      missing.push(query);
    }

    return Promise.resolve(new Response('null', { status: HTTP_STATUS.serviceUnavailable }));
  }

  return { fetch: replayFetch, missing };
}
