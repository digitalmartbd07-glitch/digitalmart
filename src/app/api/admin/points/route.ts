import { requireAdmin, requireStaff } from "@/lib/server/auth";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { getPointSettings, savePointSettings } from "@/lib/server/point-store";
import { jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function GET() {
  try {
    await requireStaff();
    const settings = await getPointSettings();
    const db = await getDb();
    let balances = { totalPoints: 0, holders: 0, top: [] as { name: string; phone: string; points: number }[] };
    if (db) {
      const users = db.collection(COLLECTIONS.users);
      const [agg, topDocs] = await Promise.all([
        users
          .aggregate<{ _id: null; totalPoints: number; holders: number }>([
            { $match: { role: "customer", points: { $gt: 0 } } },
            { $group: { _id: null, totalPoints: { $sum: "$points" }, holders: { $sum: 1 } } },
          ])
          .toArray(),
        users.find({ role: "customer", points: { $gt: 0 } }).sort({ points: -1 }).limit(8).toArray(),
      ]);
      balances = {
        totalPoints: agg[0]?.totalPoints ?? 0,
        holders: agg[0]?.holders ?? 0,
        top: topDocs.map((doc) => ({
          name: String(doc.name ?? "Customer"),
          phone: String(doc.phone ?? ""),
          points: Number(doc.points ?? 0),
        })),
      };
    }
    return jsonOk({ settings, balances });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await readJson<Record<string, unknown>>(request);
    const settings = await savePointSettings(body);
    return jsonOk({ settings });
  } catch (error) {
    return jsonError(error);
  }
}
