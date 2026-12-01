import type { ObjectId } from "mongodb";
import { COLLECTIONS, getDb } from "@/lib/server/db";

export type VisitType = "page" | "product" | "search";
export type VisitGranularity = "day" | "week" | "month";

type VisitDoc = {
  _id?: ObjectId;
  kind: "view" | "presence";
  sessionId: string;
  path: string;
  label: string;
  type: VisitType;
  country: string;
  city: string;
  createdAt: Date;
  lastSeen: Date;
};

const PRESENCE_TTL_MS = 2 * 60 * 1000;

export type ClientMeta = { ip: string; ua: string; country: string; city: string };

export function clientMeta(headers: Headers): ClientMeta {
  const forwarded = headers.get("x-forwarded-for") ?? "";
  const ip = (forwarded.split(",")[0] ?? headers.get("x-real-ip") ?? "").trim();
  const country =
    headers.get("cf-ipcountry") ?? headers.get("x-vercel-ip-country") ?? headers.get("x-country-code") ?? "";
  const rawCity = headers.get("x-vercel-ip-city") ?? headers.get("cf-ipcity") ?? "";
  let city = rawCity;
  try {
    city = rawCity ? decodeURIComponent(rawCity) : "";
  } catch {
    city = rawCity;
  }
  return {
    ip,
    ua: (headers.get("user-agent") ?? "").slice(0, 300),
    country: country.toUpperCase().slice(0, 3),
    city: city.slice(0, 80),
  };
}

declare global {
  var dmGeoCache: Map<string, { country: string; city: string; at: number }> | undefined;
}

const isPrivateIp = (ip: string) =>
  !ip ||
  ip === "::1" ||
  ip.startsWith("127.") ||
  ip.startsWith("10.") ||
  ip.startsWith("192.168.") ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(ip);

/** Country/city from the CDN headers, falling back to a geo lookup for the IP. */
export async function resolveGeo(meta: ClientMeta): Promise<{ country: string; city: string }> {
  if (meta.country) return { country: meta.country, city: meta.city };
  if (isPrivateIp(meta.ip)) return { country: "", city: "" };

  if (!global.dmGeoCache) global.dmGeoCache = new Map();
  const cached = global.dmGeoCache.get(meta.ip);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return { country: cached.country, city: cached.city };

  try {
    const response = await fetch(`https://ipapi.co/${encodeURIComponent(meta.ip)}/json/`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(1600),
    });
    if (!response.ok) return { country: "", city: "" };
    const data = (await response.json()) as { country_code?: string; country_name?: string; city?: string };
    const geo = {
      country: (data.country_code || data.country_name || "").toUpperCase().slice(0, 40),
      city: (data.city || "").slice(0, 80),
    };
    global.dmGeoCache.set(meta.ip, { ...geo, at: Date.now() });
    return geo;
  } catch {
    return { country: "", city: "" };
  }
}

export async function recordView(
  input: { sessionId: string; path: string; type: VisitType; label: string },
  meta: ClientMeta
) {
  const db = await getDb();
  if (!db) return;
  const geo = await resolveGeo(meta);
  const now = new Date();
  await db.collection<VisitDoc>(COLLECTIONS.visits).insertOne({
    kind: "view",
    sessionId: input.sessionId,
    path: input.path,
    label: input.label,
    type: input.type,
    country: geo.country,
    city: geo.city,
    createdAt: now,
    lastSeen: now,
  });
}

export async function touchPresence(
  input: { sessionId: string; path: string },
  meta: ClientMeta
) {
  const db = await getDb();
  if (!db) return;
  const geo = await resolveGeo(meta);
  const now = new Date();
  await db.collection<VisitDoc>(COLLECTIONS.visits).updateOne(
    { kind: "presence", sessionId: input.sessionId },
    {
      $set: { path: input.path, lastSeen: now, ...(geo.country ? { country: geo.country } : {}), ...(geo.city ? { city: geo.city } : {}) },
      $setOnInsert: {
        kind: "presence",
        sessionId: input.sessionId,
        label: "",
        type: "page",
        country: geo.country,
        city: geo.city,
        createdAt: now,
      },
    },
    { upsert: true }
  );
}

export async function liveVisitorCount(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  try {
    return await db
      .collection<VisitDoc>(COLLECTIONS.visits)
      .countDocuments({ kind: "presence", lastSeen: { $gte: new Date(Date.now() - PRESENCE_TTL_MS) } });
  } catch {
    return 0;
  }
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dayKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function bucketKey(date: Date, granularity: VisitGranularity) {
  if (granularity === "month") return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
  if (granularity === "week") {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    const offset = (copy.getDay() + 6) % 7;
    copy.setDate(copy.getDate() - offset);
    return dayKey(copy);
  }
  return dayKey(date);
}

export function bucketLabel(key: string, granularity: VisitGranularity) {
  const [y, m, d] = key.split("-").map(Number);
  if (granularity === "month") return `${MONTHS[(m ?? 1) - 1]} ${y}`;
  if (granularity === "week") return `Week of ${d} ${MONTHS[(m ?? 1) - 1]}`;
  return `${d} ${MONTHS[(m ?? 1) - 1]}`;
}

export type VisitSeriesPoint = { key: string; label: string; views: number; products: number; searches: number };

export type VisitOverview = {
  totals: { views: number; sessions: number; productViews: number; searches: number; live: number };
  series: VisitSeriesPoint[];
  topPages: { path: string; views: number }[];
  topProducts: { path: string; label: string; views: number }[];
  locations: { country: string; city: string; views: number }[];
  recent: { path: string; label: string; country: string; city: string; at: string }[];
};

export async function visitOverview(options: {
  from: Date;
  to: Date;
  granularity: VisitGranularity;
}): Promise<VisitOverview> {
  const empty: VisitOverview = {
    totals: { views: 0, sessions: 0, productViews: 0, searches: 0, live: 0 },
    series: [],
    topPages: [],
    topProducts: [],
    locations: [],
    recent: [],
  };
  const db = await getDb();
  if (!db) return empty;

  const collection = db.collection<VisitDoc>(COLLECTIONS.visits);
  const range = { kind: "view" as const, createdAt: { $gte: options.from, $lte: options.to } };

  const [views, productViews, searches, sessions, daily, topPages, topProducts, locations, recent, live] =
    await Promise.all([
      collection.countDocuments(range),
      collection.countDocuments({ ...range, type: "product" }),
      collection.countDocuments({ ...range, type: "search" }),
      collection.distinct("sessionId", range),
      collection
        .aggregate<{ _id: string; views: number; products: number; searches: number }>([
          { $match: range },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              views: { $sum: 1 },
              products: { $sum: { $cond: [{ $eq: ["$type", "product"] }, 1, 0] } },
              searches: { $sum: { $cond: [{ $eq: ["$type", "search"] }, 1, 0] } },
            },
          },
        ])
        .toArray(),
      collection
        .aggregate<{ _id: string; views: number }>([
          { $match: { ...range, type: "page" } },
          { $group: { _id: "$path", views: { $sum: 1 } } },
          { $sort: { views: -1 } },
          { $limit: 12 },
        ])
        .toArray(),
      collection
        .aggregate<{ _id: string; label: string; views: number }>([
          { $match: { ...range, type: "product" } },
          { $group: { _id: "$path", label: { $first: "$label" }, views: { $sum: 1 } } },
          { $sort: { views: -1 } },
          { $limit: 12 },
        ])
        .toArray(),
      collection
        .aggregate<{ _id: { country: string; city: string }; views: number }>([
          { $match: range },
          { $group: { _id: { country: "$country", city: "$city" }, views: { $sum: 1 } } },
          { $sort: { views: -1 } },
          { $limit: 14 },
        ])
        .toArray(),
      collection
        .find({ kind: "view" })
        .sort({ createdAt: -1 })
        .limit(20)
        .toArray(),
      liveVisitorCount(),
    ]);

  const buckets = new Map<string, VisitSeriesPoint>();
  const cursor = new Date(options.from);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date(options.to);
  while (cursor <= end) {
    const key = bucketKey(cursor, options.granularity);
    if (!buckets.has(key)) {
      buckets.set(key, { key, label: bucketLabel(key, options.granularity), views: 0, products: 0, searches: 0 });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  for (const row of daily) {
    const [y, m, d] = row._id.split("-").map(Number);
    const key = bucketKey(new Date(y, (m ?? 1) - 1, d), options.granularity);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.views += row.views;
      bucket.products += row.products;
      bucket.searches += row.searches;
    }
  }

  return {
    totals: { views, sessions: sessions.length, productViews, searches, live },
    series: [...buckets.values()],
    topPages: topPages.map((row) => ({ path: row._id, views: row.views })),
    topProducts: topProducts.map((row) => ({ path: row._id, label: row.label || row._id, views: row.views })),
    locations: locations.map((row) => ({
      country: row._id.country || "Unknown",
      city: row._id.city || "",
      views: row.views,
    })),
    recent: recent.map((row) => ({
      path: row.path,
      label: row.label,
      country: row.country || "Unknown",
      city: row.city || "",
      at: row.createdAt.toISOString(),
    })),
  };
}
