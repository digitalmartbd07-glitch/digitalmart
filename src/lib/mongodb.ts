import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

declare global {
  var dmMongoClient: Promise<MongoClient> | undefined;
}

export const isMongoConfigured = Boolean(uri);

export function getMongoClient(): Promise<MongoClient> {
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (!global.dmMongoClient) {
    // M0 clusters cap at 500 connections and every serverless instance gets its own pool,
    // so keep the pool tiny and release idle sockets quickly.
    const client = new MongoClient(uri, {
      maxPoolSize: 3,
      minPoolSize: 0,
      maxIdleTimeMS: 30_000,
    });
    global.dmMongoClient = client.connect();
  }
  return global.dmMongoClient;
}
