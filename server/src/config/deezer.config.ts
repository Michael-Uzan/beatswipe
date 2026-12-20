// Deezer allows 50 requests / 5s per IP; 110ms spacing keeps us near 45.
export const DEEZER = {
  baseUrl: 'https://api.deezer.com',
  searchLimit: 10,
  minIntervalMs: 110,
  quotaErrorCode: 4,
  noDataErrorCode: 800,
  quotaRetryDelayMs: 5000,
} as const;
