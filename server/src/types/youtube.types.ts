import type { YOUTUBE_ERROR_KIND } from '../consts/youtube.consts';
import type { HttpDeps } from './http.types';

export interface YoutubeVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  description: string;
  durationSec: number;
  viewCount: number | null;
}

export type YoutubeErrorKind = (typeof YOUTUBE_ERROR_KIND)[keyof typeof YOUTUBE_ERROR_KIND];

export interface PlaylistVideo extends YoutubeVideo {
  position: number;
}

export interface PlaylistVideos {
  videos: PlaylistVideo[];
  unavailableIds: string[];
}

export interface YoutubeClient {
  getPlaylistVideos: (playlistId: string) => Promise<PlaylistVideos>;
}

export interface YoutubeClientConfig {
  apiKey: string;
  http: HttpDeps;
}
