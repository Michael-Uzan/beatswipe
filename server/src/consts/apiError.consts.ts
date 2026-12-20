export const API_ERROR_MESSAGE = {
  notFound: 'Not found',
  invalidJson: 'Request body is not valid JSON',
  internal: 'Internal server error',
  validation: 'Request body is invalid',
  invalidPlaylistUrl: 'Paste a public YouTube or YouTube Music playlist link',
  playlistNotFound: 'Playlist not found or not public',
  youtubeUpstream: 'YouTube is not answering right now, try again',
  deezerUpstream: 'Deezer is not answering right now, try again',
  videoNotFound: 'That video is not in this playlist',
  noMatch: 'No Deezer track found for that artist and title',
  trackNotFound: 'Track not found',
} as const;
