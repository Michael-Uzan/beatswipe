import { GUESS } from '../config/guess.config';
import { SOURCE_STATUS } from '../consts/enrich.consts';
import { DEEZER_ALBUM_TYPE } from '../consts/guess.consts';
import type { DeezerMedia } from '../types/deezer.types';
import type { AlbumDetails, GuessDeps, MusicbrainzFacts } from '../types/guess.types';
import type { TrackRecord } from '../types/store.types';
import { withTimeout } from '../utils/async.utils';
import { normalizeForCompare } from '../utils/text.utils';

interface Answer<T> {
  value: T | null;
  failed: boolean;
}

// A hits collection by the artist is type "album" too: its date gives it away.
function isLaterRelease(record: TrackRecord): boolean {
  const songYear = record.releaseYear?.trusted ? record.releaseYear.year : null;
  const release = record.enrichment?.deezerRelease;
  if (songYear === null || release?.status !== SOURCE_STATUS.found) {
    return false;
  }
  const albumYear = Number(release.data.releaseDate.slice(0, 4));

  return albumYear - songYear > GUESS.albumMaxYearsLate;
}

export function albumDetails(record: TrackRecord, media: DeezerMedia): AlbumDetails {
  const isOwn = normalizeForCompare(media.albumArtist) === normalizeForCompare(record.artist);
  const isAlbum = media.albumType === DEEZER_ALBUM_TYPE.album;
  const album = isOwn && isAlbum && !isLaterRelease(record) ? media.albumTitle : null;
  const albumPending = album === null;
  const imageUrl = isOwn ? media.coverUrl : media.artistImageUrl;

  return { album, albumPending, imageUrl };
}

async function ask<T>(
  isWanted: boolean,
  question: () => Promise<T | null>,
  onError: GuessDeps['onError'],
): Promise<Answer<T>> {
  if (!isWanted) {
    return { value: null, failed: false };
  }

  try {
    const value = await withTimeout(question(), GUESS.factsTimeoutMs, 'musicbrainz');

    return { value, failed: false };
  } catch (error) {
    onError(error);

    return { value: null, failed: true };
  }
}

// Only asks for what is still missing, so a saved answer is never replaced.
export async function musicbrainzFacts(
  known: MusicbrainzFacts,
  record: TrackRecord,
  deps: GuessDeps,
): Promise<MusicbrainzFacts> {
  const source = record.enrichment?.musicbrainz;
  if (source?.status !== SOURCE_STATUS.found) {
    const { album, coverCount } = known;

    return { album, albumPending: false, coverCount, factsDone: true };
  }
  const { recordingId } = source.data;
  // Started together, so their equal timeouts cap the whole MusicBrainz step.
  const [firstAlbum, covers] = await Promise.all([
    ask(
      known.albumPending,
      () => deps.musicbrainz.firstAlbum(recordingId, record.artist),
      deps.onError,
    ),
    ask(known.coverCount === null, () => deps.musicbrainz.coverCount(recordingId), deps.onError),
  ]);
  const album = known.album ?? firstAlbum.value;
  const coverCount = known.coverCount ?? covers.value;
  const factsDone = !firstAlbum.failed && !covers.failed;

  return { album, albumPending: firstAlbum.failed, coverCount, factsDone };
}
