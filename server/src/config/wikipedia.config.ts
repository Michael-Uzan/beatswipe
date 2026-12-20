export const WIKIPEDIA = {
  apiUrl: 'https://en.wikipedia.org/w/api.php',
  searchLimit: 5,
  // Wikimedia rate-limits fast clients; past ~10 quick calls it starts refusing.
  minIntervalMs: 1000,
  retryDelaysMs: [2000, 4000],
} as const;
