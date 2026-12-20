// Empty Deezer results expire sooner: the catalog grows.
export const CACHE_TTL_SEC = {
  youtubePlaylist: 21_600,
  deezerSearch: 2_592_000,
  deezerSearchEmpty: 86_400,
  wikiSearch: 2_592_000,
  rawLyrics: 3_600,
} as const;

export const CACHE = { redisTimeoutMs: 500 } as const;
