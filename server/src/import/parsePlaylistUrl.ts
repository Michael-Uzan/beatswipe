import {
  ALLOWED_URL_PROTOCOLS,
  CURATED_PLAYLIST_PREFIX,
  DEFAULT_URL_SCHEME,
  MIX_PLAYLIST_PREFIX,
  PLAYLIST_QUERY_PARAM,
  UNSUPPORTED_PLAYLIST_IDS,
  URL_SCHEME_PATTERN,
  YOUTUBE_HOSTS,
} from '../consts/youtube.consts';

function isSupportedPlaylistId(playlistId: string): boolean {
  const isPrivateList = (UNSUPPORTED_PLAYLIST_IDS as readonly string[]).includes(playlistId);
  const isCurated = playlistId.startsWith(CURATED_PLAYLIST_PREFIX);
  const isMix = playlistId.startsWith(MIX_PLAYLIST_PREFIX) && !isCurated;

  return playlistId.length > 0 && !isPrivateList && !isMix;
}

export function parsePlaylistUrl(input: string): string | null {
  const trimmed = input.trim();
  // Links copied from an address bar often lack the scheme.
  const withScheme = URL_SCHEME_PATTERN.test(trimmed) ? trimmed : `${DEFAULT_URL_SCHEME}${trimmed}`;
  if (!URL.canParse(withScheme)) {
    return null;
  }
  const url = new URL(withScheme);
  const isAllowedProtocol = (ALLOWED_URL_PROTOCOLS as readonly string[]).includes(url.protocol);
  const isYoutubeHost = (YOUTUBE_HOSTS as readonly string[]).includes(url.hostname);
  if (!isAllowedProtocol || !isYoutubeHost) {
    return null;
  }
  const playlistId = url.searchParams.get(PLAYLIST_QUERY_PARAM) ?? '';

  return isSupportedPlaylistId(playlistId) ? playlistId : null;
}
