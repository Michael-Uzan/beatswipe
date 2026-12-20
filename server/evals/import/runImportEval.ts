import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { ImportedVideo } from '@beatswipe/shared';

import { createDeezerClient } from '../../src/sources/deezer/createDeezerClient';
import { describeError } from '../../src/utils/errors.utils';
import { IMPORT_EVAL } from './importEval.config';
import type { ImportBaseline, ImportScore, Label, MatchScore } from './importEval.types';
import { replayDeezer } from './replayDeezer';
import { importRecording, loadRecordings, readJson } from './replayImport';
import { scoreMatch } from './scoreMatch';
import { scoreParse } from './scoreParse';

async function replayAll(): Promise<{ videos: ImportedVideo[]; playlists: number }> {
  const recordings = await loadRecordings();
  if (recordings.length === 0) {
    throw new Error('No recordings yet: run eval:record first');
  }
  const file = IMPORT_EVAL.deezerSearchesFile;
  const replay = replayDeezer(
    existsSync(file) ? await readJson<Record<string, unknown>>(file) : {},
  );
  const deezer = createDeezerClient({
    http: { fetch: replay.fetch, sleep: () => Promise.resolve() },
    throttle: (task) => task(),
  });
  const settled = await Promise.allSettled(recordings.map((item) => importRecording(item, deezer)));
  if (replay.missing.length > 0) {
    throw new Error(`${replay.missing.length} Deezer queries not recorded: run eval:record-deezer`);
  }
  const videos = settled.flatMap((result) => {
    if (result.status === 'rejected') {
      throw result.reason;
    }

    return result.value;
  });

  return { videos, playlists: recordings.length };
}

function report(parse: ImportScore, match: MatchScore, playlists: number): void {
  const { misses, byRule, ...parseHeadline } = parse;
  const { misses: matchMisses, byVia, ...matchHeadline } = match;
  console.log(`Import eval — ${playlists} playlists`);
  console.table(parseHeadline);
  console.table(byRule);
  for (const miss of misses) {
    console.log(
      `miss ${miss.videoId}: got ${JSON.stringify(miss.got)} expected ${JSON.stringify(miss.expected)}`,
    );
  }
  console.log('Deezer match');
  console.table(matchHeadline);
  console.table(byVia);
  for (const miss of matchMisses) {
    console.log(
      `match miss ${miss.videoId}: got ${JSON.stringify(miss.got)} expected ${JSON.stringify(miss.expected)}`,
    );
  }
}

async function save(parse: ImportScore, match: MatchScore): Promise<void> {
  const date = new Date().toISOString().slice(0, 10);
  const file = path.join(IMPORT_EVAL.resultsDir, `${date}-import.json`);
  await mkdir(IMPORT_EVAL.resultsDir, { recursive: true });
  await writeFile(file, `${JSON.stringify({ date, score: parse, match }, null, 2)}\n`);
  console.log(`saved ${file}`);
}

function checkBaseline(parse: ImportScore, match: MatchScore, baseline: ImportBaseline): void {
  const { matchAccuracy, falseMatchRate } = baseline;
  if (matchAccuracy === undefined || falseMatchRate === undefined) {
    throw new Error(
      'No match baseline yet: add matchAccuracy and falseMatchRate to baselines/import.json',
    );
  }
  const problems = [
    parse.bothCorrect < baseline.bothCorrect
      ? `bothCorrect ${parse.bothCorrect} < ${baseline.bothCorrect}`
      : null,
    match.matchAccuracy < matchAccuracy
      ? `matchAccuracy ${match.matchAccuracy} < ${matchAccuracy}`
      : null,
    match.falseMatchRate > falseMatchRate
      ? `falseMatchRate ${match.falseMatchRate} > ${falseMatchRate}`
      : null,
  ].filter((problem) => problem !== null);
  if (problems.length > 0) {
    throw new Error(`Worse than the baseline: ${problems.join(', ')}`);
  }
  console.log(`baseline held: bothCorrect, matchAccuracy and falseMatchRate`);
}

async function main(): Promise<void> {
  const { videos, playlists } = await replayAll();
  const labels = await readJson<Label[]>(IMPORT_EVAL.labelsFile);
  const parse = scoreParse(videos, labels);
  const match = scoreMatch(videos, labels);
  report(parse, match, playlists);
  if (process.argv.includes(IMPORT_EVAL.saveFlag)) {
    await save(parse, match);
  }
  if (!existsSync(IMPORT_EVAL.baselineFile)) {
    throw new Error('No baseline yet: write baselines/import.json');
  }
  checkBaseline(parse, match, await readJson<ImportBaseline>(IMPORT_EVAL.baselineFile));
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
