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
import {
  mbIsrcResponseSchema,
  mbRecordingSchema,
  mbReleasesResponseSchema,
  mbWorkSchema,
} from './musicbrainz.schemas';
import { countCovers, firstAlbumTitle, performedWorkId } from './musicbrainz.utils';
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

  async function releasePage(recordingId: string, offset: number) {
    const filters = `recording=${encodeURIComponent(recordingId)}&type=album&status=official`;
    const paging = `limit=${MUSICBRAINZ.releaseLimit}&offset=${offset}`;
    const path = `/release?${filters}&inc=release-groups+artist-credits&${paging}&fmt=json`;
    const response = await request(`${MUSICBRAINZ.baseUrl}${path}`);
    const parsed = mbReleasesResponseSchema.safeParse(response.body);
    if (response.status !== HTTP_STATUS.ok || !parsed.success) {
      throw new MusicbrainzError(LOOKUP_FAILED);
    }

    return parsed.data;
  }

  async function firstAlbum(recordingId: string, artist: string): Promise<string | null> {
    const first = await releasePage(recordingId, 0);
    const total = first['release-count'];
    // The earliest release could be on any page, so it is all of them or no answer.
    if (total > MUSICBRAINZ.releaseLimit * MUSICBRAINZ.releaseMaxPages) {
      return null;
    }
    const releases = [...first.releases];
    for (
      let offset = MUSICBRAINZ.releaseLimit;
      offset < total;
      offset += MUSICBRAINZ.releaseLimit
    ) {
      const page = await releasePage(recordingId, offset);
      releases.push(...page.releases);
    }

    return firstAlbumTitle(releases, artist);
  }

  async function coverCount(recordingId: string): Promise<number | null> {
    const workId = performedWorkId(await getRecording(recordingId));
    if (workId === null) {
      return null;
    }
    const path = `/work/${encodeURIComponent(workId)}?inc=recording-rels&fmt=json`;
    const response = await request(`${MUSICBRAINZ.baseUrl}${path}`);
    const parsed = mbWorkSchema.safeParse(response.body);
    if (response.status !== HTTP_STATUS.ok || !parsed.success) {
      throw new MusicbrainzError(LOOKUP_FAILED);
    }

    return countCovers(parsed.data);
  }

  return { lookupIsrc, getRecording, firstAlbum, coverCount };
}
