import { type Db, ObjectId, type WithId } from 'mongodb';

import { COLLECTION } from '../consts/db.consts';
import type {
  MongoStores,
  NewPlaylist,
  PlaylistStore,
  StoredPlaylist,
  TrackRecord,
  TrackStore,
} from '../types/store.types';

type PlaylistDoc = NewPlaylist;
type TrackDoc = Omit<TrackRecord, 'isrc'> & { _id: string };

// ObjectId.isValid also accepts any 12-char string; only 24 hex chars are real ids.
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

function toStored(doc: WithId<PlaylistDoc>): StoredPlaylist {
  const { _id, ...rest } = doc;

  return { id: _id.toHexString(), ...rest };
}

function createPlaylistStore(db: Db): PlaylistStore {
  const collection = db.collection<PlaylistDoc>(COLLECTION.playlists);

  return {
    findById: async (id) => {
      if (!OBJECT_ID_PATTERN.test(id)) {
        return null;
      }
      const doc = await collection.findOne({ _id: new ObjectId(id) });

      return doc ? toStored(doc) : null;
    },
    findBySource: async (source, sourceId) => {
      const doc = await collection.findOne({ source, sourceId });

      return doc ? toStored(doc) : null;
    },
    upsert: async (playlist) => {
      const { source, sourceId, ...changes } = playlist;
      const doc = await collection.findOneAndUpdate(
        { source, sourceId },
        { $set: changes, $setOnInsert: { source, sourceId } },
        { upsert: true, returnDocument: 'after' },
      );
      if (!doc) {
        throw new Error('playlist upsert returned no document');
      }

      return toStored(doc);
    },
  };
}

function createTrackStore(db: Db): TrackStore {
  const collection = db.collection<TrackDoc>(COLLECTION.tracks);

  return {
    upsertMany: async (tracks) => {
      if (tracks.length === 0) {
        return;
      }
      const operations = tracks.map(({ isrc, ...fields }) => ({
        // $set, not replace: later phases add enrichment fields to the same document.
        updateOne: { filter: { _id: isrc }, update: { $set: fields }, upsert: true },
      }));
      await collection.bulkWrite(operations);
    },
  };
}

export function createMongoStores(db: Db): MongoStores {
  return { playlists: createPlaylistStore(db), tracks: createTrackStore(db) };
}
