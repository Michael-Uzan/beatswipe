import { hashKey } from '../utils/hash.utils';

export function youtubePlaylistKey(playlistId: string): string {
  return `yt:playlist:${playlistId}`;
}

// Hashed: keys stay short and the raw artist/title text never shows up in Redis key listings.
export function deezerSearchKey(query: string): string {
  return `deezer:search:${hashKey(query)}`;
}

export function wikiSearchKey(query: string): string {
  return `wiki:${hashKey(query)}`;
}

export function rawLyricsKey(isrc: string): string {
  return `lyrics:raw:${isrc}`;
}
