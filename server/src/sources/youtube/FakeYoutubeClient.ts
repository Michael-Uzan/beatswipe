import type { PlaylistVideo, PlaylistVideos, YoutubeClient } from '../../types/youtube.types';

// Test double: returns canned videos (or throws) and counts calls.
export class FakeYoutubeClient implements YoutubeClient {
  calls: string[] = [];
  private readonly reply: PlaylistVideos | Error;

  constructor(reply: PlaylistVideos | Error = { videos: [], unavailableIds: [] }) {
    this.reply = reply;
  }

  getPlaylistVideos(playlistId: string): Promise<PlaylistVideos> {
    this.calls.push(playlistId);
    if (this.reply instanceof Error) {
      return Promise.reject(this.reply);
    }

    return Promise.resolve(this.reply);
  }
}

export function fakePlaylistVideo(overrides: Partial<PlaylistVideo> = {}): PlaylistVideo {
  const base: PlaylistVideo = {
    position: 1,
    videoId: 'vid1',
    title: 'Johnny Cash - Hurt (Official Video)',
    channelTitle: 'JohnnyCashVEVO',
    description: '',
    durationSec: 218,
    viewCount: null,
  };

  return { ...base, ...overrides };
}
