import { requireStaff } from "@/lib/server/auth";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { jsonError, jsonOk } from "@/lib/server/http";
import { bucketKey, bucketLabel } from "@/lib/server/visits";
import type { ReportGranularity, ReportSeriesPoint, ReportsPayload } from "@/lib/reports";

function parseDate(value: string | null, fallback: Date, edge: "start" | "end") {
  if (!value) return fallback;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T${edge === "start" ? "00:00:00" : "23:59:59.999"}`)
    : new Date(value);
  return Number.isFinite(date.getTime()) ? date : fallback;
}

function buildBuckets(from: Date, to: Date, granularity: ReportGranularity) {
  const buckets = new Map<string, ReportSeriesPoint>();
  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  while (cursor <= to) {
    const key = bucketKey(cursor, granularity);
    if (!buckets.has(key)) {
      buckets.set(key, { key, label: bucketLabel(key, granularity), orders: 0, revenue: 0, points: 0 });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return buckets;
}

export async function GET(request: Request) {
  try {
    await requireStaff();
    const url = new URL(request.url);
    const now = new Date();
    const fallbackFrom = new Date(now);
    fallbackFrom.setDate(fallbackFrom.getDate() - 29);
    fallbackFrom.setHours(0, 0, 0, 0);

    let from = parseDate(url.searchParams.get("from"), fallbackFrom, "start");
    let to = parseDate(url.searchParams.get("to"), now, "end");
    if (from > to) [from, to] = [to, from];

    const granularityParam = url.searchParams.get("granularity");
    const granularity: ReportGranularity =
      granularityParam === "week" || granularityParam === "month" ? granularityParam : "day";

    const db = await getDb();
    const empty: ReportsPayload = {
      range: { from: from.toISOString(), to: to.toISOString(), granularity },
      orders: {
        count: 0,
        revenue: 0,
        items: 0,
        avg: 0,
        cancelled: 0,
        series: [],
        statuses: [],
        topProducts: [],
        topCustomers: [],
      },
      payments: { methods: [], statuses: [], recent: [] },
      coupons: [],
      points: { issued: 0, orders: 0, series: [], top: [] },
      customers: 0,
    };
    if (!db) return jsonOk(empty);

    const orders = db.collection(COLLECTIONS.orders);
    const range = { createdAt: { $gte: from, $lte: to } };
    const revenueRange = { ...range, status: { $nin: ["cancelled", "returned"] } };

    const [
      count,
      cancelled,
      revenueAgg,
      itemsAgg,
      statusRows,
      dailyRows,
      topProductRows,
      topCustomerRows,
      methodRows,
      paymentStatusRows,
      recentDocs,
      couponRows,
      pointsAgg,
      pointsDailyRows,
      topPointDocs,
      customers,
    ] = await Promise.all([
      orders.countDocuments(range),
      orders.countDocuments({ ...range, status: { $in: ["cancelled", "returned"] } }),
      orders
        .aggregate<{ _id: null; total: number }>([{ $match: revenueRange }, { $group: { _id: null, total: { $sum: "$total" } } }])
        .toArray(),
      orders
        .aggregate<{ _id: null; items: number }>([
          { $match: revenueRange },
          { $unwind: "$items" },
          { $group: { _id: null, items: { $sum: "$items.qty" } } },
        ])
        .toArray(),
      orders
        .aggregate<{ _id: string; count: number }>([{ $match: range }, { $group: { _id: "$status", count: { $sum: 1 } } }])
        .toArray(),
      orders
        .aggregate<{ _id: string; orders: number; revenue: number; points: number }>([
          { $match: range },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              orders: { $sum: 1 },
              revenue: { $sum: { $cond: [{ $in: ["$status", ["cancelled", "returned"]] }, 0, "$total"] } },
              points: { $sum: { $cond: [{ $in: ["$status", ["cancelled", "returned"]] }, 0, { $ifNull: ["$pointsEarned", 0] }] } },
            },
          },
        ])
        .toArray(),
      orders
        .aggregate<{ _id: string; name: string; qty: number; revenue: number }>([
          { $match: revenueRange },
          { $unwind: "$items" },
          {
            $group: {
              _id: "$items.slug",
              name: { $first: "$items.name" },
              qty: { $sum: "$items.qty" },
              revenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } },
            },
          },
          { $sort: { revenue: -1 } },
          { $limit: 8 },
        ])
        .toArray(),
      orders
        .aggregate<{ _id: string; name: string; city: string; orders: number; spend: number }>([
          { $match: range },
          {
            $group: {
              _id: "$customer.phone",
              name: { $first: "$customer.name" },
              city: { $first: "$customer.city" },
              orders: { $sum: 1 },
              spend: { $sum: { $cond: [{ $in: ["$status", ["cancelled", "returned"]] }, 0, "$total"] } },
            },
          },
          { $sort: { spend: -1 } },
          { $limit: 8 },
        ])
        .toArray(),
      orders
        .aggregate<{ _id: string; label: string; count: number; total: number }>([
          { $match: revenueRange },
          {
            $group: {
              _id: "$payment.method",
              label: { $first: "$payment.label" },
              count: { $sum: 1 },
              total: { $sum: "$total" },
            },
          },
          { $sort: { total: -1 } },
        ])
        .toArray(),
      orders
        .aggregate<{ _id: string; count: number; total: number }>([
          { $match: range },
          {
            $group: {
              _id: "$payment.status",
              count: { $sum: 1 },
              total: { $sum: { $cond: [{ $in: ["$status", ["cancelled", "returned"]] }, 0, "$total"] } },
            },
          },
        ])
        .toArray(),
      orders.find(range).sort({ createdAt: -1 }).limit(10).toArray(),
      orders
        .aggregate<{ _id: string; uses: number; discount: number; revenue: number }>([
          { $match: { ...revenueRange, couponCode: { $nin: [null, ""] } } },
          {
            $group: {
              _id: "$couponCode",
              uses: { $sum: 1 },
              discount: { $sum: "$discount" },
              revenue: { $sum: "$total" },
            },
          },
          { $sort: { uses: -1 } },
          { $limit: 12 },
        ])
        .toArray(),
      orders
        .aggregate<{ _id: null; issued: number; orders: number }>([
          { $match: revenueRange },
          {
            $group: {
              _id: null,
              issued: { $sum: { $ifNull: ["$pointsEarned", 0] } },
              orders: { $sum: { $cond: [{ $gt: [{ $ifNull: ["$pointsEarned", 0] }, 0] }, 1, 0] } },
            },
          },
        ])
        .toArray(),
      orders
        .aggregate<{ _id: string; points: number }>([
          { $match: revenueRange },
          { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, points: { $sum: { $ifNull: ["$pointsEarned", 0] } } } },
        ])
        .toArray(),
      orders
        .find({ ...range, pointsEarned: { $gt: 0 }, status: { $nin: ["cancelled", "returned"] } })
        .sort({ pointsEarned: -1 })
        .limit(8)
        .toArray(),
      db.collection(COLLECTIONS.users).countDocuments({ role: "customer" }),
    ]);

    const buckets = buildBuckets(from, to, granularity);
    for (const row of dailyRows) {
      const [y, m, d] = row._id.split("-").map(Number);
      const bucket = buckets.get(bucketKey(new Date(y, (m ?? 1) - 1, d), granularity));
      if (bucket) {
        bucket.orders += row.orders;
        bucket.revenue += row.revenue;
        bucket.points += row.points;
      }
    }

    const pointBuckets = buildBuckets(from, to, granularity);
    for (const row of pointsDailyRows) {
      const [y, m, d] = row._id.split("-").map(Number);
      const bucket = pointBuckets.get(bucketKey(new Date(y, (m ?? 1) - 1, d), granularity));
      if (bucket) bucket.points += row.points;
    }

    const revenue = revenueAgg[0]?.total ?? 0;
    const payload: ReportsPayload = {
      range: { from: from.toISOString(), to: to.toISOString(), granularity },
      orders: {
        count,
        revenue,
        items: itemsAgg[0]?.items ?? 0,
        avg: count ? Math.round(revenue / Math.max(count - cancelled, 1)) : 0,
        cancelled,
        series: [...buckets.values()],
        statuses: statusRows.map((row) => ({ status: row._id, count: row.count })),
        topProducts: topProductRows.map((row) => ({ name: row.name, slug: row._id, qty: row.qty, revenue: row.revenue })),
        topCustomers: topCustomerRows.map((row) => ({
          name: row.name || "Guest",
          city: row.city || "—",
          orders: row.orders,
          spend: row.spend,
        })),
      },
      payments: {
        methods: methodRows.map((row) => ({ key: row._id, label: row.label || row._id, count: row.count, total: row.total })),
        statuses: paymentStatusRows.map((row) => ({ key: row._id, count: row.count, total: row.total })),
        recent: recentDocs.map((doc) => ({
          orderNumber: doc.orderNumber,
          total: doc.total,
          method: doc.payment?.method ?? "",
          label: doc.payment?.label ?? doc.payment?.method ?? "",
          trxId: doc.payment?.trxId ?? null,
          status: doc.payment?.status ?? "unpaid",
          at: new Date(doc.createdAt).toISOString(),
        })),
      },
      coupons: couponRows.map((row) => ({ code: row._id, uses: row.uses, discount: row.discount, revenue: row.revenue })),
      points: {
        issued: pointsAgg[0]?.issued ?? 0,
        orders: pointsAgg[0]?.orders ?? 0,
        series: [...pointBuckets.values()].map((bucket) => ({ key: bucket.key, label: bucket.label, points: bucket.points })),
        top: topPointDocs.map((doc) => ({
          orderNumber: doc.orderNumber,
          customer: doc.customer?.name || "Guest",
          points: doc.pointsEarned ?? 0,
          at: new Date(doc.createdAt).toISOString(),
        })),
      },
      customers,
    };

    return jsonOk(payload);
  } catch (error) {
    return jsonError(error);
  }
}
