import type { ObjectId } from "mongodb";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { membershipFor, type Membership } from "@/lib/tiers";

export async function lifetimeSpend(userId: ObjectId): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const [row] = await db
    .collection(COLLECTIONS.orders)
    .aggregate<{ total: number }>([
      { $match: { userId, status: { $ne: "cancelled" } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ])
    .toArray();
  return Math.round(row?.total ?? 0);
}

export async function membershipForUser(user: { _id: ObjectId; points?: number }): Promise<Membership> {
  const spend = await lifetimeSpend(user._id);
  return membershipFor({ spend, points: user.points ?? 0 });
}
