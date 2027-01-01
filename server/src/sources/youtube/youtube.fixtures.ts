interface FakeVideo {
  id: string;
  title: string;
  channelTitle?: string;
  description?: string;
  duration?: string;
  viewCount?: string;
}

export function playlistItemsBody(videoIds: string[]) {
  const items = videoIds.map((videoId) => ({
    kind: 'youtube#playlistItem',
    contentDetails: { videoId },
  }));

  return { kind: 'youtube#playlistItemListResponse', nextPageToken: 'NEXT_PAGE', items };
}

export function videosBody(videos: FakeVideo[]) {
  const items = videos.map((video) => ({
    kind: 'youtube#video',
    id: video.id,
    snippet: {
      title: video.title,
      channelTitle: video.channelTitle ?? 'Some Channel',
      description: video.description ?? '',
      tags: ['ignored'],
    },
    contentDetails: { duration: video.duration ?? 'PT3M30S' },
    statistics: video.viewCount === undefined ? undefined : { viewCount: video.viewCount },
  }));

  return { kind: 'youtube#videoListResponse', items };
}

export function errorBody(code: number, reason: string) {
  return { error: { code, message: reason, errors: [{ reason, domain: 'youtube' }] } };
}
