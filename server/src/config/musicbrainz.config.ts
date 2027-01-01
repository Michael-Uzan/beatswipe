// MusicBrainz allows 1 request/s per IP; the margin keeps us off its 503 "busy" replies.
export const MUSICBRAINZ = {
  baseUrl: 'https://musicbrainz.org/ws/2',
  minIntervalMs: 1100,
  releaseLimit: 100,
  releaseMaxPages: 3,
  // Global 503 "busy" replies come in bursts (~40% of calls in the Dec 2026 eval): wait out the window.
  retryDelaysMs: [2000, 6000, 15000],
} as const;
