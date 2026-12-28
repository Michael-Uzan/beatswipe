import type { TrackRecord } from '../../src/types/store.types';

// Records in quiz order per playlist, lyrics enrichment removed (no real lyrics in git).
export interface EnrichedFixture {
  playlists: { playlistId: string; records: TrackRecord[] }[];
}
