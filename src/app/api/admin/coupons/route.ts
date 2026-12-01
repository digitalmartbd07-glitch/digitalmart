import { COLLECTIONS, getDb } from "@/lib/server/db";
import { requireStaff } from "@/lib/server/auth";
import { getCoupons } from "@/lib/server/coupons";
import { ApiError, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";

const TYPES = ["percent", "flat", "shipping"];

export async function GET() {
  try {
    await requireStaff();
    const coupons = await getCoupons(true);
    return jsonOk({
      coupons: coupons.map((coupon) => ({
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minSpend: coupon.minSpend,
        label: coupon.label,
        active: coupon.active,
        expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString() : null,
        usedCount: coupon.usedCount ?? 0,
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireStaff();
    const body = await readJson<{
      code?: string;
      type?: string;
      value?: number;
      minSpend?: number;
      label?: string;
      active?: boolean;
      expiresAt?: string;
    }>(request);

    const code = cleanString(body.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    const type = TYPES.includes(String(body.type)) ? (body.type as string) : "percent";
    const value = Math.max(0, Number(body.value) || 0);
    const minSpend = Math.max(0, Number(body.minSpend) || 0);
    const label = cleanString(body.label, 160);
    if (code.length < 3) throw new ApiError(400, "Coupon code must be at least 3 characters.");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    const exists = await db.collection(COLLECTIONS.coupons).findOne({ code });
    if (exists) throw new ApiError(409, "This coupon code already exists.");

    await db.collection(COLLECTIONS.coupons).insertOne({
      code,
      type,
      value,
      minSpend,
      label: label || `${code} discount`,
      active: body.active !== false,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      usedCount: 0,
      createdAt: new Date(),
    });
    return jsonOk({ code });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireStaff();
    const body = await readJson<{
      code?: string;
      type?: string;
      value?: number;
      minSpend?: number;
      label?: string;
      active?: boolean;
      expiresAt?: string | null;
    }>(request);
    const code = cleanString(body.code, 30).toUpperCase();
    if (!code) throw new ApiError(400, "Coupon code is required.");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    const update: Record<string, unknown> = {};
    if (body.type && TYPES.includes(body.type)) update.type = body.type;
    if (typeof body.value === "number") update.value = Math.max(0, body.value);
    if (typeof body.minSpend === "number") update.minSpend = Math.max(0, body.minSpend);
    if (typeof body.label === "string") update.label = cleanString(body.label, 160);
    if (typeof body.active === "boolean") update.active = body.active;
    if (body.expiresAt !== undefined) update.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    const result = await db.collection(COLLECTIONS.coupons).updateOne({ code }, { $set: update });
    if (result.matchedCount === 0) throw new ApiError(404, "Coupon not found.");
    return jsonOk({});
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireStaff();
    const url = new URL(request.url);
    const code = cleanString(url.searchParams.get("code"), 30).toUpperCase();
    if (!code) throw new ApiError(400, "Coupon code is required.");
    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    await db.collection(COLLECTIONS.coupons).deleteOne({ code });
    return jsonOk({});
  } catch (error) {
    return jsonError(error);
  }
}
