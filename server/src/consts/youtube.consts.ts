export const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
] as const;

export const ALLOWED_URL_PROTOCOLS = ['https:', 'http:'] as const;

// Watch Later, Liked and YouTube Music Liked are always private to their owner.
export const UNSUPPORTED_PLAYLIST_IDS = ['WL', 'LL', 'LM'] as const;

// RD… are auto-generated mixes; the Data API can't list them.
export const MIX_PLAYLIST_PREFIX = 'RD';

// RDCLAK… are YouTube Music's curated playlists: same prefix, but the API reads them.
export const CURATED_PLAYLIST_PREFIX = 'RDCLAK';

export const PLAYLIST_QUERY_PARAM = 'list';

export const URL_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:\/\//i;

export const DEFAULT_URL_SCHEME = 'https://';

// Retrying never helps with these: the playlist is private, missing, or the id is malformed (400 invalid).
export const PLAYLIST_NOT_FOUND_REASONS = [
  'playlistNotFound',
  'playlistItemsNotAccessible',
  'invalid',
] as const;

export const YOUTUBE_ERROR_KIND = {
  playlistNotFound: 'playlistNotFound',
  upstream: 'upstream',
} as const;
