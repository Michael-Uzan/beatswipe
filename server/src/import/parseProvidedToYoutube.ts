import {
  PROVIDED_TO_FIELD_SEPARATOR,
  PROVIDED_TO_MARKER,
  RELEASED_ON_PATTERN,
} from '../consts/titleNoise.consts';
import type { ArtistTitle } from '../types/parsedTitle.types';

// YouTube Music art tracks: "Provided to YouTube by X", blank line, then "Title · Artist · Artist".
export function parseProvidedToYoutube(description: string): ArtistTitle | null {
  const lines = description.split('\n').map((line) => line.trim());
  const markerIndex = lines.findIndex((line) => line.startsWith(PROVIDED_TO_MARKER));
  if (markerIndex === -1) {
    return null;
  }
  const trackLine = lines.slice(markerIndex + 1).find((line) => line.length > 0) ?? '';
  const [title = '', artist = ''] = trackLine.split(PROVIDED_TO_FIELD_SEPARATOR);
  if (!title || !artist) {
    return null;
  }

  return { artist: artist.trim(), title: title.trim() };
}

export function readReleaseYear(description: string): number | null {
  const match = RELEASED_ON_PATTERN.exec(description);

  return match?.[1] ? Number(match[1]) : null;
}
