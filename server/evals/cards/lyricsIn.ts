import type { EnrichedFixture } from './cards.types';

// ISRCs of records that still carry lyrics enrichment (the repo is public: none may).
export function lyricsIn(fixture: EnrichedFixture): string[] {
  return fixture.playlists.flatMap(({ records }) =>
    records
      .filter((record) => record.enrichment?.lyrics !== undefined)
      .map((record) => record.isrc),
  );
}
