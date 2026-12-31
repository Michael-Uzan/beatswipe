import type { QuizTrack } from '../../src/types/templates.types';
import type { TrackRecord } from '../../src/types/store.types';

// Records in quiz order per playlist, lyrics enrichment removed (no real lyrics in git).
export interface EnrichedFixture {
  playlists: { playlistId: string; records: TrackRecord[] }[];
}

export interface SamplePlaylist {
  tracks: QuizTrack[];
  // Every matched song, which can be more than the quiz tracks.
  lengthsSec: number[];
}
