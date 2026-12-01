import type { Db } from "mongodb";
import { getMongoClient, isMongoConfigured } from "@/lib/mongodb";

export const DB_NAME = process.env.MONGODB_DB || "digitalmart";

export const COLLECTIONS = {
  users: "users",
  sessions: "sessions",
  orders: "orders",
  coupons: "coupons",
  catalog: "catalog",
  content: "site_content",
  notifications: "notifications",
  mailSettings: "mail_settings",
  visits: "visits",
  security: "security_events",
  blockedIps: "blocked_ips",
  liveChat: "chat_threads",
} as const;

declare global {
  var dmDbInstance: Db | undefined;
  var dmIndexesReady: Promise<void> | undefined;
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    db.collection(COLLECTIONS.users).createIndex({ email: 1 }, { unique: true, sparse: true }),
    db.collection(COLLECTIONS.users).createIndex({ phone: 1 }, { sparse: true }),
    db.collection(COLLECTIONS.sessions).createIndex({ tokenHash: 1 }, { unique: true }),
    db
      .collection(COLLECTIONS.sessions)
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection(COLLECTIONS.orders).createIndex({ orderNumber: 1 }, { unique: true }),
    db.collection(COLLECTIONS.orders).createIndex({ userId: 1, createdAt: -1 }),
    db.collection(COLLECTIONS.orders).createIndex({ "customer.phone": 1 }),
    db.collection(COLLECTIONS.orders).createIndex({ createdAt: -1 }),
    db.collection(COLLECTIONS.coupons).createIndex({ code: 1 }, { unique: true }),
    db.collection(COLLECTIONS.notifications).createIndex({ createdAt: -1 }),
    db.collection(COLLECTIONS.notifications).createIndex({ read: 1, createdAt: -1 }),
    db.collection(COLLECTIONS.visits).createIndex({ kind: 1, createdAt: -1 }),
    db.collection(COLLECTIONS.visits).createIndex({ kind: 1, lastSeen: -1 }),
    db.collection(COLLECTIONS.visits).createIndex({ sessionId: 1 }),
    db.collection(COLLECTIONS.security).createIndex({ createdAt: -1 }),
    db.collection(COLLECTIONS.security).createIndex({ ip: 1, type: 1, createdAt: -1 }),
    db.collection(COLLECTIONS.blockedIps).createIndex({ ip: 1 }, { unique: true }),
    db.collection(COLLECTIONS.liveChat).createIndex({ visitorId: 1 }, { unique: true }),
    db.collection(COLLECTIONS.liveChat).createIndex({ lastMessageAt: -1 }),
    db.collection(COLLECTIONS.liveChat).createIndex({ unreadForAdmin: 1, lastMessageAt: -1 }),
  ]);
}

export async function getDb(): Promise<Db | null> {
  if (!isMongoConfigured) return null;
  if (!global.dmDbInstance) {
    const client = await getMongoClient();
    global.dmDbInstance = client.db(DB_NAME);
  }
  if (!global.dmIndexesReady) {
    global.dmIndexesReady = ensureIndexes(global.dmDbInstance).catch((error) => {
      global.dmIndexesReady = undefined;
      throw error;
    });
  }
  await global.dmIndexesReady;
  return global.dmDbInstance;
}
