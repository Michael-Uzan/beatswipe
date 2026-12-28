import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { enrichQuizTracks } from '../enrich/enrichQuizTracks';
import { liveEnrichSetup } from '../enrich/liveEnrichSetup';
import { importRecording, loadRecordings } from '../import/replayImport';
import { pickQuizTracks } from '../../src/enrich/pickQuizTracks';
import type { TrackRecord } from '../../src/types/store.types';
import { describeError } from '../../src/utils/errors.utils';
import { CARDS_EVAL } from './cards.config';
import type { EnrichedFixture } from './cards.types';

// Lyrics removed: the repo is public, no real lyrics in git.
function withoutLyrics(record: TrackRecord): TrackRecord {
  const { lyrics: _lyrics, ...enrichment } = record.enrichment ?? {};

  return { ...record, enrichment };
}

// Usage: pnpm --filter server eval:record-enriched. Live network, ~15 min (Michael runs it).
// Saves each playlist's records in quiz order; cards:sample builds the quiz tracks.
async function record(): Promise<EnrichedFixture> {
  const recordings = await loadRecordings();
  const { replayedDeezer, tracks, deps } = await liveEnrichSetup();
  const fixture: EnrichedFixture = { playlists: [] };
  for (const recording of recordings) {
    const videos = await importRecording(recording, replayedDeezer, tracks);
    await enrichQuizTracks(videos, deps, tracks);
    const records = pickQuizTracks(videos).flatMap((video) => {
      const record = tracks.records.get(video.match.track?.isrc ?? '');

      return record ? [record] : [];
    });
    const clean = records.map(withoutLyrics);
    console.log(`${recording.playlistId}: ${clean.length} tracks`);
    fixture.playlists.push({ playlistId: recording.playlistId, records: clean });
  }

  return fixture;
}

async function main(): Promise<void> {
  const fixture = await record();
  await mkdir(path.dirname(CARDS_EVAL.fixtureFile), { recursive: true });
  await writeFile(CARDS_EVAL.fixtureFile, `${JSON.stringify(fixture, null, 2)}\n`);
  console.log(`saved ${CARDS_EVAL.fixtureFile}`);
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
