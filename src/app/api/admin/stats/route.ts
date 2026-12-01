import { COLLECTIONS, getDb } from "@/lib/server/db";
import { requireStaff } from "@/lib/server/auth";
import { orderStats, listOrdersAdmin } from "@/lib/server/orders";
import { jsonError, jsonOk } from "@/lib/server/http";

export async function GET() {
  try {
    await requireStaff();
    const [stats, recent, db] = await Promise.all([orderStats(), listOrdersAdmin({ limit: 8 }), getDb()]);
    const customers =
      (await db?.collection(COLLECTIONS.users).countDocuments({ role: "customer" })) ?? 0;
    return jsonOk({ stats: { ...stats, customers }, recentOrders: recent.orders });
  } catch (error) {
    return jsonError(error);
  }
}
