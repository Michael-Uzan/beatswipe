// Shaped from the song object in the GetSongBPM API docs (Dec 2026; tempo arrives as a string).
// TODO(gate): replace with a recorded /search body once Michael has a key.
export function gsbSong(overrides: Record<string, unknown> = {}) {
  return {
    id: 'o2r0L',
    title: 'Master of Puppets',
    uri: 'https://getsongbpm.com/song/master-of-puppets/o2r0L',
    tempo: '220',
    time_sig: '4/4',
    key_of: 'Em',
    open_key: '2m',
    danceability: 55,
    acousticness: 0,
    artist: {
      id: 'nZR',
      name: 'Metallica',
      uri: 'https://getsongbpm.com/artist/metallica/nZR',
      genres: ['heavy metal', 'rock'],
      from: 'US',
      mbid: '65f4f0c5-ef9e-490c-aee3-909e7ae6b2ab',
    },
    ...overrides,
  };
}

export function gsbSearchBody(songs: unknown[]) {
  return { search: songs };
}

// Undocumented; any non-list `search` is treated as "no results".
export const gsbNoResultBody = { search: { error: 'no result' } };
