import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

declare global {
  // eslint-disable-next-line no-var -- cached across dev hot-reloads
  var dmMongoClient: Promise<MongoClient> | undefined;
}

export const isMongoConfigured = Boolean(uri);

export function getMongoClient(): Promise<MongoClient> {
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (!global.dmMongoClient) {
    const client = new MongoClient(uri, { maxPoolSize: 10 });
    global.dmMongoClient = client.connect();
  }
  return global.dmMongoClient;
}
