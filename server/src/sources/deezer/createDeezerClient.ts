import type { z, ZodType } from 'zod';

import { DEEZER } from '../../config/deezer.config';
import type {
  DeezerClient,
  DeezerClientConfig,
  DeezerMedia,
  DeezerTrack,
} from '../../types/deezer.types';
import {
  deezerAlbumSchema,
  deezerMediaTrackSchema,
  deezerSearchResponseSchema,
  deezerTrackResponseSchema,
} from './deezer.schemas';
import { DeezerError } from './DeezerError';
import { createDeezerRequest, deezerErrorCode } from './deezerRequest';

type SearchItem = z.infer<typeof deezerSearchResponseSchema>['data'][number];

// Never puts the query in the message: it is user playlist content.
const SEARCH_FAILED = 'deezer search failed';
const TRACK_FAILED = 'deezer track lookup failed';
const MEDIA_FAILED = 'deezer media lookup failed';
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

function parseMedia<T>(body: unknown, schema: ZodType<T>): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new DeezerError(MEDIA_FAILED);
  }

  return parsed.data;
}

export function createDeezerClient(config: DeezerClientConfig): DeezerClient {
  const searchRequest = createDeezerRequest(config, SEARCH_FAILED);
  const trackRequest = createDeezerRequest(config, TRACK_FAILED);
  const mediaRequest = createDeezerRequest(config, MEDIA_FAILED);

  async function search(query: string): Promise<DeezerTrack[]> {
    const url = `${DEEZER.baseUrl}/search?q=${encodeURIComponent(query)}&limit=${DEEZER.searchLimit}`;

    return toTracks(await searchRequest(url));
  }

  async function getTrack(deezerId: number): Promise<{ releaseDate: string | null }> {
    const body = await trackRequest(`${DEEZER.baseUrl}/track/${deezerId}`);
    const releaseDate = toReleaseDate(body);

    return { releaseDate };
  }

  async function getMedia(deezerId: number): Promise<DeezerMedia> {
    const trackBody = await mediaRequest(`${DEEZER.baseUrl}/track/${deezerId}`);
    const track = parseMedia(trackBody, deezerMediaTrackSchema);
    const albumBody = await mediaRequest(`${DEEZER.baseUrl}/album/${track.album.id}`);
    const album = parseMedia(albumBody, deezerAlbumSchema);
    // Deezer sends "" for a missing link.
    const previewUrl = track.preview || null;
    const coverUrl = track.album.cover_big || null;
    const artistImageUrl = track.artist.picture_big || null;
    const media = {
      previewUrl,
      albumTitle: track.album.title,
      albumArtist: album.artist.name,
      albumType: album.record_type,
      coverUrl,
      artistImageUrl,
    };

    return media;
  }

  return { search, getTrack, getMedia };
}
