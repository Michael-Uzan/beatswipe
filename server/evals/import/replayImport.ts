import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import type { ImportedVideo } from '@beatswipe/shared';

import { FakeTrackStore } from '../../src/db/FakeTrackStore';
import { fakeImportDeps } from '../../src/import/fakeImportDeps';
import { importPlaylist } from '../../src/import/importPlaylist';
import { createYoutubeClient } from '../../src/sources/youtube/createYoutubeClient';
import type { DeezerClient } from '../../src/types/deezer.types';
import { IMPORT_EVAL } from './importEval.config';
import type { Recording } from './importEval.types';
import { replayFetch } from './replayFetch';

export async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

export async function loadRecordings(): Promise<Recording[]> {
  const names = (await readdir(IMPORT_EVAL.recordingsDir)).filter((name) => name.endsWith('.json'));

  return Promise.all(
    names.map((name) => readJson<Recording>(path.join(IMPORT_EVAL.recordingsDir, name))),
  );
}

// The real import pipeline over a recorded playlist: YouTube replayed, stores in memory.
export async function importRecording(
  recording: Recording,
  deezer: DeezerClient,
  tracks: FakeTrackStore = new FakeTrackStore(),
): Promise<ImportedVideo[]> {
  const youtube = createYoutubeClient({
    apiKey: IMPORT_EVAL.replayApiKey,
    http: { fetch: replayFetch(recording), sleep: () => Promise.resolve() },
  });
  const url = `https://www.youtube.com/playlist?list=${recording.playlistId}`;
  const imported = await importPlaylist(url, { ...fakeImportDeps(), youtube, deezer, tracks });

  return imported.videos;
}
