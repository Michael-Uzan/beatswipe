import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';

import { DEEZER } from '../../src/config/deezer.config';
import { createDeezerClient } from '../../src/sources/deezer/createDeezerClient';
import { deezerSearchResponseSchema } from '../../src/sources/deezer/deezer.schemas';
import { createThrottle } from '../../src/sources/http/createThrottle';
import { sleep } from '../../src/utils/async.utils';
import { describeError } from '../../src/utils/errors.utils';
import { IMPORT_EVAL } from './importEval.config';
import { importRecording, loadRecordings, readJson } from './replayImport';

async function saveSearches(file: string, searches: Record<string, unknown>): Promise<void> {
  const sorted = Object.fromEntries(
    Object.entries(searches).sort(([a], [b]) => a.localeCompare(b)),
  );
  await writeFile(file, `${JSON.stringify(sorted, null, 2)}\n`);
}

// Usage: pnpm --filter server eval:record-deezer. No key needed: Deezer search is public.
// Already-recorded queries are served from the file, so only new ones hit Deezer.
async function main(): Promise<void> {
  const file = IMPORT_EVAL.deezerSearchesFile;
  const searches = existsSync(file) ? await readJson<Record<string, unknown>>(file) : {};
  const before = Object.keys(searches).length;

  async function recordingFetch(input: string | URL | Request, init?: RequestInit) {
    const href = input instanceof Request ? input.url : input.toString();
    const query = new URL(href).searchParams.get('q') ?? '';
    if (Object.hasOwn(searches, query)) {
      return new Response(JSON.stringify(searches[query]), { status: 200 });
    }
    const response = await fetch(input, init);
    // Zod drops every field the client doesn't read (image and signed preview urls included).
    const parsed = deezerSearchResponseSchema.safeParse(await response.clone().json());
    if (parsed.success) {
      searches[query] = parsed.data;
    }

    return response;
  }

  const throttle = createThrottle({
    minIntervalMs: DEEZER.minIntervalMs,
    now: () => Date.now(),
    sleep,
  });
  const deezer = createDeezerClient({ http: { fetch: recordingFetch, sleep }, throttle });
  // Saved after every playlist, so a crash or quota stop keeps the work done so far.
  for (const recording of await loadRecordings()) {
    await importRecording(recording, deezer);
    await saveSearches(file, searches);
  }
  console.log(`${Object.keys(searches).length - before} new Deezer queries → ${file}`);
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
