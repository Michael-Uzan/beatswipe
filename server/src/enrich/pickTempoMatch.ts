import { GETSONGBPM } from '../config/getsongbpm.config';
import type { GsbSong } from '../types/getsongbpm.types';
import { splitArtistCredit } from '../utils/artist.utils';
import { similarity } from '../utils/similarity.utils';

function artistScore(wantedArtist: string, artist: string): number {
  const scores = splitArtistCredit(wantedArtist).map((part) => similarity(part, artist));

  return Math.max(...scores);
}

export function pickTempoMatch(
  wanted: { artist: string; title: string },
  songs: GsbSong[],
): GsbSong | null {
  let best: { song: GsbSong; score: number } | null = null;
  for (const song of songs) {
    const title = similarity(wanted.title, song.title);
    const artist = artistScore(wanted.artist, song.artist);
    const qualifies =
      song.tempo !== null &&
      title >= GETSONGBPM.minTitleScore &&
      artist >= GETSONGBPM.minArtistScore;
    if (qualifies && (!best || title + artist > best.score)) {
      best = { song, score: title + artist };
    }
  }

  return best?.song ?? null;
}
