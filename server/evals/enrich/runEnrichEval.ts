import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { describeError } from '../../src/utils/errors.utils';
import { importRecording, loadRecordings, readJson } from '../import/replayImport';
import { ENRICH_EVAL } from './enrichEval.config';
import type { EnrichCoverage, EnrichEvalTrack, WikiLabels } from './enrichEval.types';
import { enrichQuizTracks } from './enrichQuizTracks';
import { liveEnrichSetup } from './liveEnrichSetup';
import { scoreCoverage } from './scoreCoverage';

// Usage: pnpm --filter server eval:enrich. Live network (MusicBrainz, Deezer, Wikipedia, LRCLIB,
// GetSongBPM if its key is set); imports replay the recorded YouTube + Deezer data.
async function runAll(): Promise<EnrichEvalTrack[]> {
  const recordings = await loadRecordings();
  const { replayedDeezer, tracks, deps } = await liveEnrichSetup();
  const results: EnrichEvalTrack[] = [];
  for (const recording of recordings) {
    const videos = await importRecording(recording, replayedDeezer, tracks);
    const enriched = await enrichQuizTracks(videos, deps, tracks);
    console.log(`${recording.playlistId}: ${enriched.length} tracks`);
    results.push(...enriched);
  }

  return results;
}

function report(coverage: EnrichCoverage, tracks: EnrichEvalTrack[], labels: WikiLabels): void {
  const { bySource, wiki, ...headline } = coverage;
  console.log(`Enrich eval — ${coverage.tracks} quiz tracks`);
  console.table(bySource);
  console.table({ ...headline, ...wiki });
  for (const track of tracks.filter((item) => item.isrc in labels)) {
    const expected = labels[track.isrc] ?? null;
    if (track.wikiPage !== expected) {
      console.log(
        `wiki ${track.isrc} ${track.artist} - ${track.title}: got ${track.wikiPage} expected ${expected}`,
      );
    }
  }
  for (const track of tracks.filter((item) => item.hasLyrics && !item.chorusFound)) {
    console.log(`no chorus: ${track.isrc} ${track.artist} - ${track.title}`);
  }
}

async function save(coverage: EnrichCoverage, tracks: EnrichEvalTrack[]): Promise<void> {
  const date = new Date().toISOString().slice(0, 10);
  const file = path.join(ENRICH_EVAL.resultsDir, `${date}-enrich.json`);
  await mkdir(ENRICH_EVAL.resultsDir, { recursive: true });
  await writeFile(file, `${JSON.stringify({ date, coverage, tracks }, null, 2)}\n`);
  console.log(`saved ${file}`);
}

async function main(): Promise<void> {
  const labels = existsSync(ENRICH_EVAL.wikiLabelsFile)
    ? await readJson<WikiLabels>(ENRICH_EVAL.wikiLabelsFile)
    : {};
  const tracks = await runAll();
  const coverage = scoreCoverage(tracks, labels);
  report(coverage, tracks, labels);
  await save(coverage, tracks);
  if (coverage.wiki.precision < ENRICH_EVAL.minWikiPrecision) {
    console.log(`wiki precision ${coverage.wiki.precision} < ${ENRICH_EVAL.minWikiPrecision}`);
  }
  if (coverage.chorusFoundRate < ENRICH_EVAL.minChorusRate) {
    console.log(`chorus rate ${coverage.chorusFoundRate} < ${ENRICH_EVAL.minChorusRate}`);
  }
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
