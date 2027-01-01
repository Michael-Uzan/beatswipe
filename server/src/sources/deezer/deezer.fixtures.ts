interface FakeItem {
  id?: number;
  title?: string;
  titleShort?: string;
  artist?: string;
  album?: string;
  duration?: number;
  rank?: number;
  isrc?: string | null;
  readable?: boolean;
}

// Shaped like a real /search item (Johnny Cash - Hurt, Dec 2026), trimmed of image urls.
export function deezerItem(item: FakeItem = {}) {
  const title = item.title ?? 'Hurt';
  const base = {
    id: item.id ?? 128846783,
    readable: item.readable ?? true,
    title,
    title_short: item.titleShort ?? title,
    title_version: '',
    link: 'https://www.deezer.com/track/128846783',
    duration: item.duration ?? 216,
    rank: item.rank ?? 806548,
    explicit_lyrics: false,
    preview: 'https://cdnt-preview.dzcdn.net/api/1/1/c/b/8/0/x.mp3?hdnea=exp=1~hmac=signed',
    artist: { id: 405, name: item.artist ?? 'Johnny Cash', type: 'artist' },
    album: {
      id: 13619731,
      title: item.album ?? 'American IV: The Man Comes Around',
      type: 'album',
    },
    type: 'track',
  };
  const isrc = item.isrc === undefined ? 'USDJ20200650' : item.isrc;

  return isrc === null ? base : { ...base, isrc };
}

export function searchBody(items: ReturnType<typeof deezerItem>[]) {
  return { data: items, total: items.length };
}

// Deezer reports errors with HTTP 200 and this body; code 4 = quota.
export function deezerErrorBody(code: number) {
  return { error: { type: 'Exception', message: 'Quota limit exceeded', code } };
}

// Real /track/{id} reply (Dec 2026), trimmed: this compilation's date, not the 2002 original.
export function trackBody(releaseDate: string | null = '2013-01-15') {
  const base = { id: 128846783, isrc: 'USDJ20200650', title: 'Hurt', bpm: 0, rank: 806548 };

  return releaseDate === null ? base : { ...base, release_date: releaseDate };
}

export function mediaTrackBody(preview: string | undefined = 'https://preview.test/a.mp3') {
  const album = { id: 13619731, title: 'American IV', cover_big: 'https://img.test/cover.jpg' };
  const artist = { name: 'Johnny Cash', picture_big: 'https://img.test/artist.jpg' };

  return { id: 128846783, preview, album, artist };
}

export function albumBody() {
  return { id: 13619731, record_type: 'album', artist: { name: 'Johnny Cash' } };
}
