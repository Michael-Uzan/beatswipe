import type { QuizTrack } from '../types/templates.types';

// Two songs called "Hallelujah" would read the same on a card, so those get their artist.
export function labelTracks(tracks: QuizTrack[]): QuizTrack[] {
  const counts = new Map<string, number>();
  for (const track of tracks) {
    counts.set(track.label, (counts.get(track.label) ?? 0) + 1);
  }

  return tracks.map((track) => {
    const shared = (counts.get(track.label) ?? 0) > 1;

    return shared ? { ...track, label: `${track.label} (${track.artist})` } : track;
  });
}

// A person anchor ("Taylor Swift was born in 1989") needs the singer on each song it compares.
export function withArtistLabels(tracks: QuizTrack[]): QuizTrack[] {
  return tracks.map((track) => {
    const title = track.label.replace(` (${track.artist})`, '');

    return { ...track, label: `${title} by ${track.artist}` };
  });
}
