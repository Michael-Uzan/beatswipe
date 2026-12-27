import type { Db } from 'mongodb';

import { TEMPLATES } from '../config/templates.config';
import { COLLECTION, SECONDS_PER_DAY } from '../consts/db.consts';

export async function ensureIndexes(db: Db): Promise<void> {
  await db
    .collection(COLLECTION.playlists)
    .createIndex({ source: 1, sourceId: 1 }, { unique: true }, undefined);
  const quizzes = db.collection(COLLECTION.quizzes);
  // Quizzes (and the replay history read from them) expire after quizTtlDays.
  await quizzes.createIndex(
    { createdAt: 1 },
    { expireAfterSeconds: TEMPLATES.quizTtlDays * SECONDS_PER_DAY },
    undefined,
  );
  await quizzes.createIndex({ playlistId: 1, createdAt: -1 }, {}, undefined);
}
