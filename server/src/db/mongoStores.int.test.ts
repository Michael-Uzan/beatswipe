import { type Db, MongoClient } from 'mongodb';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { loadEnv } from '../config/loadEnv';
import type { NewPlaylist, TrackRecord } from '../types/store.types';
import { createMongoStores } from './createMongoStores';
import { ensureIndexes } from './ensureIndexes';

function newPlaylist(sourceId: string, videoCount: number): NewPlaylist {
  return {
    source: 'youtube',
    sourceId,
    importedAt: new Date('2026-12-18T10:00:00Z'),
    videos: [],
    unavailable: Array.from({ length: videoCount }, (_, i) => `gone${i}`),
  };
}

function trackRecord(title: string): TrackRecord {
  return {
    isrc: 'USDJ20200650',
    deezerId: 128846783,
    title,
    titleShort: title,
    artist: 'Johnny Cash',
    album: 'American IV',
    durationSec: 216,
    rank: 806548,
    matchedAt: new Date('2026-12-18T10:00:00Z'),
  };
}

describe('mongo stores against real mongo', () => {
  let client: MongoClient;
  let db: Db;

  beforeAll(async () => {
    client = await MongoClient.connect(loadEnv(process.env).mongoUrl);
    db = client.db(`beatswipe_int_${crypto.randomUUID().slice(0, 8)}`);
    await ensureIndexes(db);
  });

  afterAll(async () => {
    await db.dropDatabase();
    await client.close();
  });

  it('upserting the same playlist twice keeps one document and one id', async () => {
    const { playlists } = createMongoStores(db);
    const first = await playlists.upsert(newPlaylist('PL-same', 1));
    const second = await playlists.upsert(newPlaylist('PL-same', 2));

    expect(second.id).toBe(first.id);
    expect(second.unavailable).toHaveLength(2);
    expect(await db.collection('playlists').countDocuments({ sourceId: 'PL-same' })).toBe(1);
    expect(await playlists.findById(first.id)).toEqual(second);
    expect(await playlists.findBySource('youtube', 'PL-same')).toEqual(second);
  });

  it('findById returns null for a malformed id', async () => {
    const { playlists } = createMongoStores(db);

    await expect(playlists.findById('not-an-id')).resolves.toBeNull();
    await expect(playlists.findById('abcdefghijkl')).resolves.toBeNull();
  });

  it('upsertMany updates a track by isrc and keeps fields it does not own', async () => {
    const { tracks } = createMongoStores(db);

    await tracks.upsertMany([trackRecord('Hurt')]);
    await db
      .collection('tracks')
      .updateOne({ _id: 'USDJ20200650' as never }, { $set: { bpm: 94 } });
    await tracks.upsertMany([trackRecord('Hurt (2002)')]);
    await tracks.upsertMany([]);

    const docs = await db
      .collection('tracks')
      .find({ _id: 'USDJ20200650' as never })
      .toArray();
    expect(docs).toHaveLength(1);
    expect(docs[0]?.title).toBe('Hurt (2002)');
    expect(docs[0]?.bpm).toBe(94);
  });

  it('the unique index rejects a second playlist with the same source id', async () => {
    const { playlists } = createMongoStores(db);
    await playlists.upsert(newPlaylist('PL-unique', 0));

    await expect(
      db.collection('playlists').insertOne({ ...newPlaylist('PL-unique', 0) }),
    ).rejects.toMatchObject({ code: 11000 });
  });
});
