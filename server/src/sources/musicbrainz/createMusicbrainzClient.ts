import { MUSICBRAINZ } from '../../config/musicbrainz.config';
import { USER_AGENT } from '../../config/userAgent.config';
import { HTTP_STATUS } from '../../consts/http.consts';
import type { JsonResponse } from '../../types/http.types';
import type {
  MbRecording,
  MbRecordingRef,
  MusicbrainzClient,
  MusicbrainzClientConfig,
} from '../../types/musicbrainz.types';
import { fetchJson } from '../http/fetchJson';
import { mbIsrcResponseSchema, mbRecordingSchema } from './musicbrainz.schemas';
import { MusicbrainzError } from './MusicbrainzError';

// Never names the isrc or id: the message may reach logs.
const LOOKUP_FAILED = 'musicbrainz lookup failed';
const RECORDING_INCLUDES = 'artist-rels+work-rels+work-level-rels+artist-credits';

export function createMusicbrainzClient(config: MusicbrainzClientConfig): MusicbrainzClient {
  async function request(url: string): Promise<JsonResponse> {
    try {
      const options = {
        headers: { 'user-agent': USER_AGENT },
        retryDelaysMs: MUSICBRAINZ.retryDelaysMs,
      };

      return await config.throttle(() => fetchJson(url, config.http, 'MusicBrainz', options));
    } catch (error) {
      throw new MusicbrainzError(LOOKUP_FAILED, { cause: error });
    }
  }

  async function lookupIsrc(isrc: string): Promise<MbRecordingRef[]> {
    const response = await request(
      `${MUSICBRAINZ.baseUrl}/isrc/${encodeURIComponent(isrc)}?fmt=json`,
    );
    if (response.status === HTTP_STATUS.notFound) {
      return [];
    }
    const parsed = mbIsrcResponseSchema.safeParse(response.body);
    if (response.status !== HTTP_STATUS.ok || !parsed.success) {
      throw new MusicbrainzError(LOOKUP_FAILED);
    }

    const refs = parsed.data.recordings.map((recording) => ({
      id: recording.id,
      title: recording.title,
      lengthMs: recording.length ?? null,
      firstReleaseDate: recording['first-release-date'] ?? null,
    }));

    return refs;
  }

  async function getRecording(id: string): Promise<MbRecording> {
    const path = `/recording/${encodeURIComponent(id)}?inc=${RECORDING_INCLUDES}&fmt=json`;
    const response = await request(`${MUSICBRAINZ.baseUrl}${path}`);
    const parsed = mbRecordingSchema.safeParse(response.body);
    if (response.status !== HTTP_STATUS.ok || !parsed.success) {
      throw new MusicbrainzError(LOOKUP_FAILED);
    }

    return parsed.data;
  }

  return { lookupIsrc, getRecording };
}
