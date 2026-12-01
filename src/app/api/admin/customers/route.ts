import { COLLECTIONS, getDb } from "@/lib/server/db";
import { requireStaff } from "@/lib/server/auth";
import { jsonError, jsonOk } from "@/lib/server/http";

export async function GET() {
  try {
    await requireStaff();
    const db = await getDb();
    if (!db) return jsonOk({ customers: [] });

    const customers = await db
      .collection(COLLECTIONS.users)
      .aggregate([
        { $match: { role: "customer" } },
        {
          $lookup: {
            from: COLLECTIONS.orders,
            localField: "_id",
            foreignField: "userId",
            as: "orders",
          },
        },
        {
          $project: {
            _id: 0,
            id: { $toString: "$_id" },
            name: 1,
            email: 1,
            phone: 1,
            points: { $ifNull: ["$points", 0] },
            status: 1,
            createdAt: 1,
            orderCount: { $size: "$orders" },
            spent: { $sum: "$orders.total" },
            lastOrderAt: { $max: "$orders.createdAt" },
          },
        },
        { $sort: { createdAt: -1 } },
        { $limit: 500 },
      ])
      .toArray();

    return jsonOk({
      customers: customers.map((customer) => ({
        ...customer,
        createdAt: customer.createdAt instanceof Date ? customer.createdAt.toISOString() : customer.createdAt,
        lastOrderAt:
          customer.lastOrderAt instanceof Date ? customer.lastOrderAt.toISOString() : customer.lastOrderAt ?? null,
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
