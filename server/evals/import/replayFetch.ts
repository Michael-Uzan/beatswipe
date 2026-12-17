import { HTTP_STATUS } from '../../src/consts/http.consts';
import type { Recording } from './importEval.types';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

// Plays a recorded playlist back to the real YouTube client, so the eval measures mapping + parsing.
export function replayFetch(recording: Recording): typeof fetch {
  return (input) => {
    const href = input instanceof Request ? input.url : input.toString();
    const { pathname } = new URL(href);
    if (pathname.endsWith('/playlistItems')) {
      return Promise.resolve(jsonResponse(HTTP_STATUS.ok, recording.playlistItems));
    }
    if (pathname.endsWith('/videos')) {
      return Promise.resolve(jsonResponse(HTTP_STATUS.ok, recording.videos));
    }

    return Promise.resolve(jsonResponse(HTTP_STATUS.notFound, null));
  };
}
