// Limit is 3000 requests/hour per key; spacing keeps bursts polite.
// Name thresholds are strict: a wrong BPM is worse than none (it would feed a false card).
export const GETSONGBPM = {
  baseUrl: 'https://api.getsong.co',
  minIntervalMs: 250,
  minTitleScore: 0.85,
  minArtistScore: 0.8,
} as const;
