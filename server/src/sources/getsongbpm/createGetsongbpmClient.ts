import { GETSONGBPM } from '../../config/getsongbpm.config';
import { HTTP_STATUS } from '../../consts/http.consts';
import type {
  GetsongbpmClient,
  GetsongbpmClientConfig,
  GsbSong,
} from '../../types/getsongbpm.types';
import type { JsonResponse } from '../../types/http.types';
import { fetchJson } from '../http/fetchJson';
import { gsbSearchResponseSchema } from './getsongbpm.schemas';
import { GetsongbpmError } from './GetsongbpmError';

const SEARCH_FAILED = 'getsongbpm search failed';

export function createGetsongbpmClient(config: GetsongbpmClientConfig): GetsongbpmClient {
  // The key goes in a header, never the url: urls end up in logs and error causes.
  const headers = { 'x-api-key': config.apiKey };

  async function request(url: string): Promise<JsonResponse> {
    try {
      return await config.throttle(() => fetchJson(url, config.http, 'GetSongBPM', { headers }));
    } catch (error) {
      throw new GetsongbpmError(SEARCH_FAILED, { cause: error });
    }
  }

  async function search(artist: string, title: string): Promise<GsbSong[]> {
    const params = new URLSearchParams({ type: 'both', lookup: `song:${title} artist:${artist}` });
    const response = await request(`${GETSONGBPM.baseUrl}/search/?${params.toString()}`);
    const parsed = gsbSearchResponseSchema.safeParse(response.body);
    if (response.status !== HTTP_STATUS.ok || !parsed.success) {
      throw new GetsongbpmError(SEARCH_FAILED);
    }
    const songs = parsed.data.search.map((song) => ({
      id: song.id,
      title: song.title,
      artist: song.artist.name,
      tempo: song.tempo,
      keyOf: song.key_of ?? null,
    }));

    return songs;
  }

  return { search };
}
