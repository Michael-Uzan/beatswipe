// Shaped like real LRCLIB replies (Dec 2026). Lyrics are INVENTED: the repo is public,
// so no real song text goes into git.

export const INVENTED_VERSE = 'Paper boats along the gutter, racing to the sea';

export const INVENTED_LYRICS = [
  INVENTED_VERSE,
  'Every streetlight hums a number only we can read',
  '',
  'Hold on, the night is turning over',
  'Hold on, the sky is getting closer',
  'We were never made of stone',
  'Hold on, hold on, we are not alone',
  '',
  'Tin can phones across the rooftops, crackling with your name',
  'Every window in the city flickers just the same',
  '',
  'Hold on, the night is turning over',
  'Hold on, the sky is getting closer',
  'We were never made of stone',
  'Hold on, hold on, we are not alone',
].join('\n');

export function lrclibTrack(overrides: Record<string, unknown> = {}) {
  return {
    id: 16232,
    name: 'Paper Boats',
    trackName: 'Paper Boats',
    artistName: 'The Inventions',
    albumName: 'Made Up',
    duration: 214.0,
    instrumental: false,
    hasWordSync: false,
    plainLyrics: INVENTED_LYRICS,
    syncedLyrics: null,
    ...overrides,
  };
}

export const lrclibNotFoundBody = {
  message: 'Failed to find specified track',
  name: 'TrackNotFound',
  statusCode: 404,
};
