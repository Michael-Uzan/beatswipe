import type { Db } from 'mongodb';

import { COLLECTION } from '../consts/db.consts';

export async function ensureIndexes(db: Db): Promise<void> {
  await db
    .collection(COLLECTION.playlists)
    .createIndex({ source: 1, sourceId: 1 }, { unique: true }, undefined);
}
