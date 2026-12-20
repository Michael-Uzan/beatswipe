export const ENRICH_SOURCE = {
  musicbrainz: 'musicbrainz',
  deezerRelease: 'deezerRelease',
  tempo: 'tempo',
  wikipedia: 'wikipedia',
  lyrics: 'lyrics',
} as const;

export const SOURCE_OUTCOME = {
  found: 'found',
  notFound: 'notFound',
  failed: 'failed',
  skipped: 'skipped',
  cached: 'cached',
} as const;
