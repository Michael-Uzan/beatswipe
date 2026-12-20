import type { z } from 'zod';

import { LRCLIB } from '../../config/lrclib.config';
import { USER_AGENT } from '../../config/userAgent.config';
import { HTTP_STATUS } from '../../consts/http.consts';
import type { JsonResponse } from '../../types/http.types';
import type {
  LrclibClient,
  LrclibClientConfig,
  LrclibLyrics,
  LyricsQuery,
} from '../../types/lrclib.types';
import { fetchJson } from '../http/fetchJson';
import { lrclibSearchSchema, lrclibTrackSchema } from './lrclib.schemas';
import { LrclibError } from './LrclibError';

// Never includes the body: it holds lyrics, which must not reach logs.
const LOOKUP_FAILED = 'lrclib lookup failed';

function toLyrics(track: z.infer<typeof lrclibTrackSchema>): LrclibLyrics {
  return { id: track.id, instrumental: track.instrumental, plainLyrics: track.plainLyrics ?? null };
}

function parseTrack(response: JsonResponse): LrclibLyrics | null {
  if (response.status === HTTP_STATUS.notFound) {
    return null;
  }
  const parsed = lrclibTrackSchema.safeParse(response.body);
  if (response.status !== HTTP_STATUS.ok || !parsed.success) {
    throw new LrclibError(LOOKUP_FAILED);
  }

  return toLyrics(parsed.data);
}

export function createLrclibClient(config: LrclibClientConfig): LrclibClient {
  const headers = { 'user-agent': USER_AGENT };

  async function request(path: string): Promise<JsonResponse> {
    try {
      const url = `${LRCLIB.baseUrl}${path}`;

      return await config.throttle(() => fetchJson(url, config.http, 'LRCLIB', { headers }));
    } catch (error) {
      throw new LrclibError(LOOKUP_FAILED, { cause: error });
    }
  }

  async function searchNear(wanted: LyricsQuery): Promise<LrclibLyrics | null> {
    const params = new URLSearchParams({ artist_name: wanted.artist, track_name: wanted.title });
    const response = await request(`/search?${params.toString()}`);
    const parsed = lrclibSearchSchema.safeParse(response.body);
    if (response.status !== HTTP_STATUS.ok || !parsed.success) {
      throw new LrclibError(LOOKUP_FAILED);
    }
    const near = parsed.data.find(
      (track) => Math.abs(track.duration - wanted.durationSec) <= LRCLIB.durationToleranceSec,
    );

    return near ? toLyrics(near) : null;
  }

  async function find(wanted: LyricsQuery): Promise<LrclibLyrics | null> {
    const params = new URLSearchParams({
      artist_name: wanted.artist,
      track_name: wanted.title,
      album_name: wanted.album,
      duration: String(wanted.durationSec),
    });
    const exact = parseTrack(await request(`/get?${params.toString()}`));

    return exact ?? searchNear(wanted);
  }

  async function getById(id: number): Promise<LrclibLyrics | null> {
    return parseTrack(await request(`/get/${id}`));
  }

  return { find, getById };
}
