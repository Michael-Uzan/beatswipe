import { ARTIST_JOINERS } from '../consts/match.consts';
import { collapseWhitespace } from './text.utils';

// The full credit plus each artist in it. Splits raw text: normalizing first would erase "&" and ",".
export function splitArtistCredit(artist: string): string[] {
  let parts = [collapseWhitespace(artist.toLowerCase().replace(/\./g, ' '))];
  for (const joiner of ARTIST_JOINERS) {
    parts = parts.flatMap((part) => part.split(joiner));
  }

  return [artist, ...parts];
}
