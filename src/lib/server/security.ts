import type { ObjectId } from "mongodb";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { notifySecurityAlert } from "@/lib/server/notifications";
import { bucketKey, bucketLabel, resolveGeo, type ClientMeta, type VisitGranularity } from "@/lib/server/visits";

export type SecurityEventType =
  | "login-failed"
  | "login-success"
  | "login-blocked"
  | "registered"
  | "password-reset"
  | "throttled"
  | "blocked";
export type SecurityGranularity = VisitGranularity;

type SecurityDoc = {
  _id?: ObjectId;
  type: SecurityEventType;
  ip: string;
  email: string;
  path: string;
  country: string;
  city: string;
  userAgent: string;
  createdAt: Date;
};

type BlockedDoc = {
  ip: string;
  reason: string;
  blockedBy: string;
  createdAt: Date;
};

const BLOCK_CACHE_MS = 30_000;

declare global {
  var dmBlockedIps: Map<string, { blocked: boolean; at: number }> | undefined;
}

export async function recordSecurityEvent(input: {
  type: SecurityEventType;
  meta: ClientMeta;
  email?: string;
  path?: string;
}): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;
    const geo = await resolveGeo(input.meta);
    await db.collection<SecurityDoc>(COLLECTIONS.security).insertOne({
      type: input.type,
      ip: input.meta.ip || "unknown",
      email: (input.email ?? "").slice(0, 160),
      path: (input.path ?? "").slice(0, 160),
      country: geo.country,
      city: geo.city,
      userAgent: input.meta.ua,
      createdAt: new Date(),
    });
  } catch {
    /* logging must never break the request it describes */
  }
}

export async function isIpBlocked(ip: string): Promise<boolean> {
  if (!ip || ip === "local" || ip === "unknown") return false;
  try {
    if (!global.dmBlockedIps) global.dmBlockedIps = new Map();
    const cached = global.dmBlockedIps.get(ip);
    if (cached && Date.now() - cached.at < BLOCK_CACHE_MS) return cached.blocked;
    const db = await getDb();
    if (!db) return false;
    const doc = await db.collection<BlockedDoc>(COLLECTIONS.blockedIps).findOne({ ip });
    global.dmBlockedIps.set(ip, { blocked: Boolean(doc), at: Date.now() });
    return Boolean(doc);
  } catch {
    return false;
  }
}

const IP_PATTERN = /^[0-9a-fA-F:.]{3,45}$/;

export async function blockIp(ip: string, reason: string, blockedBy: string): Promise<boolean> {
  if (!IP_PATTERN.test(ip)) return false;
  const db = await getDb();
  if (!db) return false;
  await db.collection<BlockedDoc>(COLLECTIONS.blockedIps).updateOne(
    { ip },
    { $set: { ip, reason: reason.slice(0, 200), blockedBy, createdAt: new Date() } },
    { upsert: true }
  );
  global.dmBlockedIps?.set(ip, { blocked: true, at: Date.now() });
  return true;
}

export async function unblockIp(ip: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.collection<BlockedDoc>(COLLECTIONS.blockedIps).deleteOne({ ip });
  global.dmBlockedIps?.delete(ip);
}

export type BlockedIp = { ip: string; reason: string; blockedBy: string; at: string };

export async function countRecentFailures(ip: string, windowMinutes = 15): Promise<number> {
  if (!ip || ip === "local" || ip === "unknown") return 0;
  const db = await getDb();
  if (!db) return 0;
  return db.collection<SecurityDoc>(COLLECTIONS.security).countDocuments({
    ip,
    type: { $in: ["login-failed", "throttled", "login-blocked"] as SecurityEventType[] },
    createdAt: { $gte: new Date(Date.now() - windowMinutes * 60_000) },
  });
}

const ALERT_COOLDOWN_MS = 30 * 60 * 1000;

declare global {
  var dmSecurityAlerts: Map<string, number> | undefined;
}

function alertDue(key: string): boolean {
  if (!global.dmSecurityAlerts) global.dmSecurityAlerts = new Map();
  const now = Date.now();
  const last = global.dmSecurityAlerts.get(key) ?? 0;
  if (now - last < ALERT_COOLDOWN_MS) return false;
  global.dmSecurityAlerts.set(key, now);
  return true;
}

const AUTO_BLOCK_AFTER = 15;
const WARN_AFTER = 6;

/* Runs after a failed/throttled sign-in: warns the owner by email and auto-blocks
   an IP that keeps hammering the login form. */
export async function respondToSignInAbuse(input: {
  ip: string;
  meta: ClientMeta;
  email: string;
}): Promise<void> {
  const { ip, meta, email } = input;
  if (!ip || ip === "local" || ip === "unknown") return;
  const failures = await countRecentFailures(ip, 15);
  if (failures < WARN_AFTER) return;
  const geo = await resolveGeo(meta);
  const location = [geo.city, geo.country].filter(Boolean).join(", ");

  if (failures >= AUTO_BLOCK_AFTER && IP_PATTERN.test(ip) && !(await isIpBlocked(ip))) {
    await blockIp(ip, `Auto-blocked after ${failures} failed sign-ins in 15 min`, "auto-security");
    if (alertDue(`block:${ip}`)) {
      await notifySecurityAlert({
        title: "IP auto-blocked after repeated failed sign-ins",
        intro: "The sign-in form was hit repeatedly from one address and that address has now been blocked automatically.",
        ip,
        email,
        location,
        failures,
        action: "IP blocked — future requests from this address are refused",
      });
    }
    return;
  }

  if (alertDue(`warn:${ip}`)) {
    await notifySecurityAlert({
      title: "Repeated failed sign-ins detected",
      intro: "Someone keeps trying to sign in with wrong passwords. If this continues the address will be blocked automatically.",
      ip,
      email,
      location,
      failures,
      action: "Monitoring — will auto-block at 15 failures",
    });
  }
}

export async function listBlockedIps(): Promise<BlockedIp[]> {
  const db = await getDb();
  if (!db) return [];
  const docs = await db
    .collection<BlockedDoc>(COLLECTIONS.blockedIps)
    .find({})
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();
  return docs.map((doc) => ({
    ip: doc.ip,
    reason: doc.reason,
    blockedBy: doc.blockedBy,
    at: doc.createdAt.toISOString(),
  }));
}

export type SecurityOverview = {
  totals: { events: number; failedLogins: number; successLogins: number; blockedAttempts: number; uniqueIps: number };
  series: { key: string; label: string; failures: number }[];
  topLocations: { country: string; city: string; events: number; failures: number }[];
  topIps: { ip: string; country: string; city: string; events: number; failures: number; lastAt: string }[];
  recent: { type: SecurityEventType; ip: string; email: string; country: string; city: string; path: string; userAgent: string; at: string }[];
};

export async function securityOverview(options: {
  from: Date;
  to: Date;
  granularity: VisitGranularity;
}): Promise<SecurityOverview> {
  const empty: SecurityOverview = {
    totals: { events: 0, failedLogins: 0, successLogins: 0, blockedAttempts: 0, uniqueIps: 0 },
    series: [],
    topLocations: [],
    topIps: [],
    recent: [],
  };
  const db = await getDb();
  if (!db) return empty;

  const collection = db.collection<SecurityDoc>(COLLECTIONS.security);
  const range = { createdAt: { $gte: options.from, $lte: options.to } };

  const [byType, uniqueIps, daily, locations, topIps, recent] = await Promise.all([
    collection
      .aggregate<{ _id: SecurityEventType; count: number }>([{ $match: range }, { $group: { _id: "$type", count: { $sum: 1 } } }])
      .toArray(),
    collection.distinct("ip", range),
    collection
      .aggregate<{ _id: string; failures: number }>([
        { $match: { ...range, type: { $in: ["login-failed", "throttled", "blocked", "login-blocked"] } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            failures: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    collection
      .aggregate<{ _id: { country: string; city: string }; events: number; failures: number }>([
        { $match: range },
        {
          $group: {
            _id: { country: "$country", city: "$city" },
            events: { $sum: 1 },
            failures: {
              $sum: { $cond: [{ $in: ["$type", ["login-failed", "throttled", "blocked", "login-blocked"]] }, 1, 0] },
            },
          },
        },
        { $sort: { failures: -1, events: -1 } },
        { $limit: 14 },
      ])
      .toArray(),
    collection
      .aggregate<{ _id: string; country: string; city: string; events: number; failures: number; lastAt: Date }>([
        { $match: range },
        {
          $group: {
            _id: "$ip",
            country: { $last: "$country" },
            city: { $last: "$city" },
            events: { $sum: 1 },
            failures: {
              $sum: { $cond: [{ $in: ["$type", ["login-failed", "throttled", "blocked", "login-blocked"]] }, 1, 0] },
            },
            lastAt: { $max: "$createdAt" },
          },
        },
        { $sort: { failures: -1, events: -1 } },
        { $limit: 12 },
      ])
      .toArray(),
    collection.find(range).sort({ createdAt: -1 }).limit(40).toArray(),
  ]);

  const counts = new Map(byType.map((row) => [row._id, row.count]));
  const buckets = new Map<string, { key: string; label: string; failures: number }>();
  const cursor = new Date(options.from);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date(options.to);
  while (cursor <= end) {
    const key = bucketKey(cursor, options.granularity);
    if (!buckets.has(key)) buckets.set(key, { key, label: bucketLabel(key, options.granularity), failures: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }
  for (const row of daily) {
    const [y, m, d] = row._id.split("-").map(Number);
    const key = bucketKey(new Date(y, (m ?? 1) - 1, d), options.granularity);
    const bucket = buckets.get(key);
    if (bucket) bucket.failures += row.failures;
  }

  return {
    totals: {
      events: [...counts.values()].reduce((sum, value) => sum + value, 0),
      failedLogins: counts.get("login-failed") ?? 0,
      successLogins: counts.get("login-success") ?? 0,
      blockedAttempts: (counts.get("blocked") ?? 0) + (counts.get("login-blocked") ?? 0) + (counts.get("throttled") ?? 0),
      uniqueIps: uniqueIps.length,
    },
    series: [...buckets.values()],
    topLocations: locations.map((row) => ({
      country: row._id.country || "Unknown",
      city: row._id.city || "",
      events: row.events,
      failures: row.failures,
    })),
    topIps: topIps.map((row) => ({
      ip: row._id,
      country: row.country || "Unknown",
      city: row.city || "",
      events: row.events,
      failures: row.failures,
      lastAt: row.lastAt.toISOString(),
    })),
    recent: recent.map((row) => ({
      type: row.type,
      ip: row.ip,
      email: row.email,
      country: row.country || "Unknown",
      city: row.city || "",
      path: row.path,
      userAgent: row.userAgent,
      at: row.createdAt.toISOString(),
    })),
  };
}
