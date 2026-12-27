import { type ImportedVideo, MATCH_STATUS, MATCH_VIA } from '@beatswipe/shared';

import type { NewPlaylist, TrackRecord } from '../types/store.types';

// Years, lengths and ranks only: enough for 10 template cards with no other source.
export function playlistTrack(index: number): TrackRecord {
  return {
    isrc: `QZTEST${String(index).padStart(6, '0')}`,
    deezerId: 9000 + index,
    title: `Song ${index}`,
    titleShort: `Song ${index}`,
    artist: `Artist ${index}`,
    album: `Album ${index}`,
    durationSec: 150 + index * 15,
    rank: 100_000 * index,
    matchedAt: new Date('2026-12-20T10:00:00Z'),
  };
}

export function releaseDateOf(index: number): string {
  return `${1970 + index * 4}-06-01`;
}

function video(position: number, record: TrackRecord | null): ImportedVideo {
  const artist = record?.artist ?? 'Nobody';
  const title = record?.title ?? `Lost ${position}`;
  const match: ImportedVideo['match'] = record
    ? {
        status: MATCH_STATUS.matched,
        via: MATCH_VIA.strict,
        score: 1,
        track: {
          isrc: record.isrc,
          deezerId: record.deezerId,
          artist,
          title,
          durationSec: record.durationSec,
        },
      }
    : { status: MATCH_STATUS.unmatched, via: null, score: null, track: null };

  return {
    position,
    videoId: `vid${position}`,
    rawTitle: `${artist} - ${title}`,
    channelTitle: artist,
    durationSec: record?.durationSec ?? 200,
    artist,
    title,
    releaseYear: null,
    rule: 'separator',
    match,
  };
}

// `matched` songs, then one unmatched video at the end.
export function quizPlaylist(
  matched: number,
  sourceId = 'PLquiz',
): {
  playlist: NewPlaylist;
  records: TrackRecord[];
} {
  const records = Array.from({ length: matched }, (_, index) => playlistTrack(index + 1));
  const videos = [
    ...records.map((record, index) => video(index + 1, record)),
    video(matched + 1, null),
  ];
  const playlist: NewPlaylist = {
    source: 'youtube',
    sourceId,
    importedAt: new Date('2026-12-20T10:00:00Z'),
    videos,
    unavailable: [],
  };

  return { playlist, records };
}
