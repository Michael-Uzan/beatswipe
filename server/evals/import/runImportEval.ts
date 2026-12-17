import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

import type { ImportedVideo } from '@beatswipe/shared';

import { importPlaylist } from '../../src/import/importPlaylist';
import { createYoutubeClient } from '../../src/sources/youtube/createYoutubeClient';
import { describeError } from '../../src/utils/errors.utils';
import { IMPORT_EVAL } from './importEval.config';
import type { ImportBaseline, ImportScore, Label, Recording } from './importEval.types';
import { replayFetch } from './replayFetch';
import { scoreParse } from './scoreParse';

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

async function loadRecordings(): Promise<Recording[]> {
  const names = (await readdir(IMPORT_EVAL.recordingsDir)).filter((name) => name.endsWith('.json'));

  return Promise.all(
    names.map((name) => readJson<Recording>(path.join(IMPORT_EVAL.recordingsDir, name))),
  );
}

async function replay(recording: Recording): Promise<ImportedVideo[]> {
  const youtube = createYoutubeClient({
    apiKey: IMPORT_EVAL.replayApiKey,
    http: { fetch: replayFetch(recording), sleep: () => Promise.resolve() },
  });
  const url = `https://www.youtube.com/playlist?list=${recording.playlistId}`;
  const imported = await importPlaylist(url, { youtube });

  return imported.videos;
}

function report(score: ImportScore, playlists: number): void {
  const { misses, byRule, ...headline } = score;
  console.log(`Import eval — ${playlists} playlists`);
  console.table(headline);
  console.table(byRule);
  for (const miss of misses) {
    console.log(
      `miss ${miss.videoId}: got ${JSON.stringify(miss.got)} expected ${JSON.stringify(miss.expected)}`,
    );
  }
}

async function save(score: ImportScore): Promise<void> {
  const date = new Date().toISOString().slice(0, 10);
  const file = path.join(IMPORT_EVAL.resultsDir, `${date}-import.json`);
  await mkdir(IMPORT_EVAL.resultsDir, { recursive: true });
  await writeFile(file, `${JSON.stringify({ date, score }, null, 2)}\n`);
  console.log(`saved ${file}`);
}

async function main(): Promise<void> {
  const recordings = await loadRecordings();
  if (recordings.length === 0) {
    throw new Error('No recordings yet: run eval:record first');
  }
  const labels = await readJson<Label[]>(IMPORT_EVAL.labelsFile);
  const videos = (await Promise.all(recordings.map(replay))).flat();
  const score = scoreParse(videos, labels);
  report(score, recordings.length);
  if (process.argv.includes(IMPORT_EVAL.saveFlag)) {
    await save(score);
  }
  if (!existsSync(IMPORT_EVAL.baselineFile)) {
    throw new Error('No baseline yet: copy bothCorrect into baselines/import.json');
  }
  const baseline = await readJson<ImportBaseline>(IMPORT_EVAL.baselineFile);
  if (score.bothCorrect < baseline.bothCorrect) {
    throw new Error(
      `bothCorrect ${score.bothCorrect} is below the baseline ${baseline.bothCorrect}`,
    );
  }
  console.log(`bothCorrect ${score.bothCorrect} ≥ baseline ${baseline.bothCorrect}`);
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
