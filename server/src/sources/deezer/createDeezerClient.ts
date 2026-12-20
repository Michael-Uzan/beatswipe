import type { z } from 'zod';

import { DEEZER } from '../../config/deezer.config';
import type { DeezerClient, DeezerClientConfig, DeezerTrack } from '../../types/deezer.types';
import { deezerSearchResponseSchema, deezerTrackResponseSchema } from './deezer.schemas';
import { DeezerError } from './DeezerError';
import { createDeezerRequest, deezerErrorCode } from './deezerRequest';

type SearchItem = z.infer<typeof deezerSearchResponseSchema>['data'][number];

// Never puts the query in the message: it is user playlist content.
const SEARCH_FAILED = 'deezer search failed';
const TRACK_FAILED = 'deezer track lookup failed';
const VALID_DATE = /^\d{4}-\d{2}-\d{2}$/;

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

function toReleaseDate(body: unknown): string | null {
  if (deezerErrorCode(body) === DEEZER.noDataErrorCode) {
    return null;
  }
  const parsed = deezerTrackResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new DeezerError(TRACK_FAILED);
  }
  const date = parsed.data.release_date ?? '';

  return VALID_DATE.test(date) && !date.startsWith('0000') ? date : null;
}

export function createDeezerClient(config: DeezerClientConfig): DeezerClient {
  const searchRequest = createDeezerRequest(config, SEARCH_FAILED);
  const trackRequest = createDeezerRequest(config, TRACK_FAILED);

  async function search(query: string): Promise<DeezerTrack[]> {
    const url = `${DEEZER.baseUrl}/search?q=${encodeURIComponent(query)}&limit=${DEEZER.searchLimit}`;

    return toTracks(await searchRequest(url));
  }

  async function getTrack(deezerId: number): Promise<{ releaseDate: string | null }> {
    const body = await trackRequest(`${DEEZER.baseUrl}/track/${deezerId}`);
    const releaseDate = toReleaseDate(body);

    return { releaseDate };
  }

  return { search, getTrack };
}
