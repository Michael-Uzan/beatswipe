import type { ZodType } from 'zod';

import { YOUTUBE } from '../../config/youtube.config';
import { HTTP_STATUS } from '../../consts/http.consts';
import { PLAYLIST_NOT_FOUND_REASONS, YOUTUBE_ERROR_KIND } from '../../consts/youtube.consts';
import type { JsonResponse } from '../../types/http.types';
import type {
  PlaylistVideo,
  PlaylistVideos,
  YoutubeClient,
  YoutubeClientConfig,
  YoutubeVideo,
} from '../../types/youtube.types';
import { parseIsoDuration } from '../../utils/isoDuration.utils';
import { fetchJson } from '../http/fetchJson';
import {
  playlistItemsResponseSchema,
  videosResponseSchema,
  youtubeErrorBodySchema,
} from './youtube.schemas';
import { YoutubeError } from './YoutubeError';

function isOk(status: number): boolean {
  return status >= HTTP_STATUS.ok && status < 300;
}

function readReasons(body: unknown): string[] {
  const parsed = youtubeErrorBodySchema.safeParse(body);

  return parsed.success ? parsed.data.error.errors.map((item) => item.reason) : [];
}

function isPlaylistMissing(response: JsonResponse): boolean {
  if (response.status === HTTP_STATUS.notFound) {
    return true;
  }
  const reasons = readReasons(response.body);

  return reasons.some((reason) =>
    (PLAYLIST_NOT_FOUND_REASONS as readonly string[]).includes(reason),
  );
}

function parseBody<T>(response: JsonResponse, schema: ZodType<T>, label: string): T {
  const parsed = schema.safeParse(response.body);
  if (!isOk(response.status) || !parsed.success) {
    const reasons = readReasons(response.body);
    const reasonText = reasons.length > 0 ? ` (${reasons.join(', ')})` : '';
    // Status + Google's reason codes only: safe to log, and enough to tell quota from schema drift.
    throw new YoutubeError(
      YOUTUBE_ERROR_KIND.upstream,
      `${label} returned ${response.status}${reasonText}`,
    );
  }

  return parsed.data;
}

function toViewCount(raw: string | undefined): number | null {
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : null;
}

export function createYoutubeClient(config: YoutubeClientConfig): YoutubeClient {
  async function get(path: string, params: Record<string, string>): Promise<JsonResponse> {
    const url = new URL(`${YOUTUBE.baseUrl}/${path}`);
    for (const [name, value] of Object.entries({ ...params, key: config.apiKey })) {
      url.searchParams.set(name, value);
    }
    try {
      return await fetchJson(url.toString(), config.http, `YouTube ${path}`);
    } catch (error) {
      throw new YoutubeError(YOUTUBE_ERROR_KIND.upstream, `YouTube ${path} failed`, {
        cause: error,
      });
    }
  }

  async function listVideoIds(playlistId: string): Promise<string[]> {
    const response = await get('playlistItems', {
      part: 'contentDetails',
      maxResults: String(YOUTUBE.maxResults),
      playlistId,
    });
    if (isPlaylistMissing(response)) {
      throw new YoutubeError(YOUTUBE_ERROR_KIND.playlistNotFound, 'YouTube playlist not found');
    }
    const body = parseBody(response, playlistItemsResponseSchema, 'YouTube playlistItems');
    const ids = body.items.map((item) => item.contentDetails.videoId);

    return [...new Set(ids)];
  }

  async function fetchVideos(ids: string[]): Promise<Map<string, YoutubeVideo>> {
    const response = await get('videos', {
      part: 'snippet,contentDetails,statistics',
      id: ids.join(','),
    });
    const body = parseBody(response, videosResponseSchema, 'YouTube videos');
    const entries = body.items.map((item): [string, YoutubeVideo] => [
      item.id,
      {
        videoId: item.id,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        description: item.snippet.description,
        durationSec: parseIsoDuration(item.contentDetails.duration),
        viewCount: toViewCount(item.statistics?.viewCount),
      },
    ]);

    return new Map(entries);
  }

  async function getPlaylistVideos(playlistId: string): Promise<PlaylistVideos> {
    const ids = await listVideoIds(playlistId);
    if (ids.length === 0) {
      return { videos: [], unavailableIds: [] };
    }
    const found = await fetchVideos(ids);
    const videos: PlaylistVideo[] = [];
    const unavailableIds: string[] = [];
    ids.forEach((videoId, i) => {
      const video = found.get(videoId);
      if (video) {
        videos.push({ ...video, position: i + 1 });
      } else {
        unavailableIds.push(videoId);
      }
    });

    return { videos, unavailableIds };
  }

  return { getPlaylistVideos };
}
