import { MongoClient } from 'mongodb';

import { CONNECT } from '../config/connect.config';

export async function connectMongo(url: string): Promise<MongoClient> {
  const client = new MongoClient(url, { serverSelectionTimeoutMS: CONNECT.timeoutMs });
  try {
    await client.connect();
    await client.db().command({ ping: 1 });
  } catch (error) {
    await client.close();
    throw error;
  }

  return client;
}
