import type { z } from 'zod';

import { DEEZER } from '../../config/deezer.config';
import type { DeezerClient, DeezerClientConfig, DeezerTrack } from '../../types/deezer.types';
import { fetchJson } from '../http/fetchJson';
import { deezerErrorBodySchema, deezerSearchResponseSchema } from './deezer.schemas';
import { DeezerError } from './DeezerError';

type SearchItem = z.infer<typeof deezerSearchResponseSchema>['data'][number];

// Never puts the query in the message: it is user playlist content.
const SEARCH_FAILED = 'deezer search failed';

function toTrack(item: SearchItem, isrc: string): DeezerTrack {
  return {
    deezerId: item.id,
    title: item.title,
    titleShort: item.title_short,
    artist: item.artist.name,
    album: item.album.title,
    durationSec: item.duration,
    isrc,
    rank: item.rank,
  };
}

function isQuotaError(body: unknown): boolean {
  const parsed = deezerErrorBodySchema.safeParse(body);

  return parsed.success && parsed.data.error.code === DEEZER.quotaErrorCode;
}

function toTracks(body: unknown): DeezerTrack[] {
  const parsed = deezerSearchResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new DeezerError(SEARCH_FAILED);
  }
  const tracks: DeezerTrack[] = [];
  for (const item of parsed.data.data) {
    if (item.isrc && item.readable !== false) {
      tracks.push(toTrack(item, item.isrc));
    }
  }

  return tracks;
}

export function createDeezerClient(config: DeezerClientConfig): DeezerClient {
  async function request(url: string): Promise<unknown> {
    try {
      const response = await config.throttle(() => fetchJson(url, config.http, 'Deezer search'));

      return response.body;
    } catch (error) {
      throw new DeezerError(SEARCH_FAILED, { cause: error });
    }
  }

  async function search(query: string): Promise<DeezerTrack[]> {
    const url = `${DEEZER.baseUrl}/search?q=${encodeURIComponent(query)}&limit=${DEEZER.searchLimit}`;
    let body = await request(url);
    // Deezer reports its 50 req / 5s quota as an HTTP 200 with an error body.
    if (isQuotaError(body)) {
      await config.http.sleep(DEEZER.quotaRetryDelayMs);
      body = await request(url);
    }

    return toTracks(body);
  }

  return { search };
}
