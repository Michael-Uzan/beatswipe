import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import { loadEnv } from '../../src/config/loadEnv';
import { parsePlaylistUrl } from '../../src/import/parsePlaylistUrl';
import { createYoutubeClient } from '../../src/sources/youtube/createYoutubeClient';
import { sleep } from '../../src/utils/async.utils';
import { describeError } from '../../src/utils/errors.utils';
import { IMPORT_EVAL } from './importEval.config';
import type { Recording } from './importEval.types';

// Usage: pnpm --filter server eval:record -- <playlist url>. Needs YOUTUBE_API_KEY in .env.
async function main(): Promise<void> {
  const url = process.argv.slice(2).find((arg) => arg !== '--') ?? '';
  const playlistId = parsePlaylistUrl(url);
  if (!playlistId) {
    throw new Error('Pass a public YouTube playlist url');
  }
  const env = loadEnv(process.env);
  const captured = new Map<string, unknown>();

  // Keeps response bodies only; the request url (with the key) is never stored.
  async function recordingFetch(
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> {
    const response = await fetch(input, init);
    const href = input instanceof Request ? input.url : input.toString();
    const endpoint = path.basename(new URL(href).pathname);
    captured.set(endpoint, await response.clone().json());

    return response;
  }

  const client = createYoutubeClient({
    apiKey: env.youtubeApiKey,
    http: { fetch: recordingFetch, sleep },
  });
  const result = await client.getPlaylistVideos(playlistId);
  const recording: Recording = {
    playlistId,
    recordedAt: new Date().toISOString(),
    playlistItems: captured.get('playlistItems'),
    videos: captured.get('videos') ?? { items: [] },
  };
  const file = path.join(IMPORT_EVAL.recordingsDir, `${playlistId}.json`);
  await writeFile(file, `${JSON.stringify(recording, null, 2)}\n`);
  console.log(
    `${result.videos.length} videos, ${result.unavailableIds.length} unavailable → ${file}`,
  );
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
