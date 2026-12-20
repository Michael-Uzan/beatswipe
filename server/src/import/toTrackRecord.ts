import type { DeezerTrack } from '../types/deezer.types';
import type { TrackRecord } from '../types/store.types';

export function toTrackRecord(track: DeezerTrack, matchedAt: Date): TrackRecord {
  return { ...track, matchedAt };
}
