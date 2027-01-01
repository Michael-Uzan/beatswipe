import type { ImportedVideo, VideoMatch } from '@beatswipe/shared';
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

const unmatched: VideoMatch = { status: 'unmatched', via: null, score: null, track: null };

function video(videoId: string): ImportedVideo {
  return {
    position: 1,
    videoId,
    rawTitle: 'x',
    channelTitle: 'ch',
    durationSec: 200,
    viewCount: null,
    artist: 'A',
    title: 'T',
    releaseYear: null,
    rule: 'separator',
    match: unmatched,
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

  it('setVideoMatch changes one video and leaves the rest', async () => {
    const { playlists } = createMongoStores(db);
    const stored = await playlists.upsert({
      ...newPlaylist('PL-set', 0),
      videos: [video('v1'), video('v2')],
    });
    const match: VideoMatch = {
      status: 'matched',
      via: 'manual',
      score: 0.9,
      track: { isrc: 'X1', deezerId: 1, artist: 'A', title: 'T', durationSec: 200 },
    };
    const updated = await playlists.setVideoMatch(stored.id, 'v2', match);

    expect(updated?.videos.map((item) => item.match)).toEqual([unmatched, match]);
    await expect(playlists.setVideoMatch(stored.id, 'nope', match)).resolves.toBeNull();
  });

  it('saving two sources separately keeps both', async () => {
    const { tracks } = createMongoStores(db);
    await tracks.upsertMany([trackRecord('Hurt')]);
    const at = new Date('2026-12-20T10:00:00Z');
    await tracks.saveEnrichment('USDJ20200650', {
      source: 'deezerRelease',
      result: { status: 'found', at, data: { releaseDate: '2002-11-05' } },
    });
    await tracks.saveEnrichment('USDJ20200650', {
      source: 'wikipedia',
      result: { status: 'notFound', at },
    });
    await tracks.saveEnrichment('USDJ20200650', { releaseYear: { year: 2002, trusted: true } });
    const [track] = await tracks.findMany(['USDJ20200650']);

    expect(track?.enrichment).toEqual({
      deezerRelease: { status: 'found', at, data: { releaseDate: '2002-11-05' } },
      wikipedia: { status: 'notFound', at },
    });
    expect(track?.releaseYear).toEqual({ year: 2002, trusted: true });
  });

  it('a re-import upsert keeps enrichment', async () => {
    const { tracks } = createMongoStores(db);
    const at = new Date('2026-12-20T10:00:00Z');
    await tracks.upsertMany([trackRecord('Hurt')]);
    await tracks.saveEnrichment('USDJ20200650', {
      source: 'lyrics',
      result: { status: 'notFound', at },
    });
    await tracks.upsertMany([trackRecord('Hurt')]);
    const [track] = await tracks.findMany(['USDJ20200650']);

    expect(track?.enrichment?.lyrics).toEqual({ status: 'notFound', at });
  });

  it('findMany returns only known isrcs, as track records', async () => {
    const { tracks } = createMongoStores(db);
    await tracks.upsertMany([trackRecord('Hurt')]);
    const found = await tracks.findMany(['USDJ20200650', 'UNKNOWN']);

    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ isrc: 'USDJ20200650', artist: 'Johnny Cash' });
    expect(found[0]).not.toHaveProperty('_id');
  });
});
