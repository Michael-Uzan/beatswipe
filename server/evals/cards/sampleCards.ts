import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { loadAnchors } from '../../src/config/anchors/loadAnchors';
import { loadEnv } from '../../src/config/loadEnv';
import { connectMongo } from '../../src/db/connectMongo';
import { createMongoStores } from '../../src/db/createMongoStores';
import { pickQuizTracks } from '../../src/enrich/pickQuizTracks';
import { toQuizTrack } from '../../src/templates/toQuizTrack';
import type { QuizTrack } from '../../src/types/templates.types';
import { describeError } from '../../src/utils/errors.utils';
import { readJson } from '../import/replayImport';
import { CARDS_EVAL } from './cards.config';
import { quizPlaylistsOf } from './quizPlaylistsOf';
import { sampleQuizzes } from './sampleQuizzes';

// Usage: pnpm cards:sample [--count 50] [--playlist <mongoId>]. Prints whole quizzes to read.
// --playlist reads local Mongo (real choruses): printed only, never written.
async function fromFixture(): Promise<QuizTrack[][]> {
  if (!existsSync(CARDS_EVAL.fixtureFile)) {
    throw new Error(`no fixture yet: run \`${CARDS_EVAL.recordCommand}\` first`);
  }

  return quizPlaylistsOf(await readJson<unknown>(CARDS_EVAL.fixtureFile));
}

async function fromMongo(playlistId: string): Promise<QuizTrack[][]> {
  const client = await connectMongo(loadEnv(process.env).mongoUrl);
  try {
    const stores = createMongoStores(client.db());
    const playlist = await stores.playlists.findById(playlistId);
    if (!playlist) {
      throw new Error(`playlist ${playlistId} not found in local Mongo`);
    }
    const picked = pickQuizTracks(playlist.videos);
    const isrcs = picked.flatMap((video) => (video.match.track ? [video.match.track.isrc] : []));
    const records = new Map((await stores.tracks.findMany(isrcs)).map((item) => [item.isrc, item]));
    const known = isrcs.flatMap((isrc) => records.get(isrc) ?? []);

    return [known.map((record, index) => toQuizTrack(record, index + 1))];
  } finally {
    await client.close();
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      count: { type: 'string', default: String(CARDS_EVAL.defaultCount) },
      playlist: { type: 'string' },
    },
  });
  const count = Number(values.count);
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`--count must be a positive whole number, got ${values.count}`);
  }
  const playlists = values.playlist ? await fromMongo(values.playlist) : await fromFixture();
  const anchors = loadAnchors({ approvedOnly: false });
  const quizzes = sampleQuizzes(playlists, count, anchors, new Date().getFullYear());
  console.log(quizzes.join('\n\n'));
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
