import { COLLECTIONS, getDb } from "@/lib/server/db";
import { DEFAULT_POINT_SETTINGS, mergePointSettings, type PointSettings } from "@/lib/points";

const POINTS_ID = "points";

type PointsDoc = {
  _id: string;
  data?: Partial<PointSettings>;
  updatedAt?: string;
};

export async function getPointSettings(): Promise<PointSettings> {
  try {
    const db = await getDb();
    if (!db) return { ...DEFAULT_POINT_SETTINGS };
    const doc = await db.collection<PointsDoc>(COLLECTIONS.content).findOne({ _id: POINTS_ID });
    return mergePointSettings(doc?.data);
  } catch {
    return { ...DEFAULT_POINT_SETTINGS };
  }
}

export async function savePointSettings(input: unknown): Promise<PointSettings> {
  const db = await getDb();
  const settings = mergePointSettings(input);
  if (!db) return settings;
  await db.collection<PointsDoc>(COLLECTIONS.content).updateOne(
    { _id: POINTS_ID },
    { $set: { data: settings, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
  return settings;
}
