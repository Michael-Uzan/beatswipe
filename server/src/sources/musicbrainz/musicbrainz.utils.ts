import type { MbRecording, MbRelease, MbWork } from '../../types/musicbrainz.types';
import { normalizeForCompare } from '../../utils/text.utils';

function isCreditedTo(release: MbRelease, wanted: string): boolean {
  return release['artist-credit'].some((credit) =>
    [credit.name, credit.artist.name].some((name) => normalizeForCompare(name) === wanted),
  );
}

export function firstAlbumTitle(releases: MbRelease[], artist: string): string | null {
  const wanted = normalizeForCompare(artist);
  // A symbol-only name normalizes to '' and would match any other such name.
  if (wanted === '') {
    return null;
  }
  const albums = releases.flatMap((release) => {
    const group = release['release-group'];
    const date = release.date ?? '';
    const isStudioAlbum =
      group?.['primary-type'] === 'Album' && (group['secondary-types'] ?? []).length === 0;

    return isStudioAlbum && /^\d{4}/.test(date) && isCreditedTo(release, wanted)
      ? [{ title: group.title, date }]
      : [];
  });
  albums.sort((a, b) => a.date.localeCompare(b.date));

  return albums[0]?.title ?? null;
}

export function performedWorkId(recording: MbRecording): string | null {
  const performance = recording.relations.find(
    (relation) => relation.type === 'performance' && relation.work,
  );

  return performance?.work?.id ?? null;
}

export function countCovers(work: MbWork): number {
  const covers = work.relations.filter(
    (relation) => relation.type === 'performance' && relation.attributes.includes('cover'),
  );

  return covers.length;
}
