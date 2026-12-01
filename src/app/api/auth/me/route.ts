import { ObjectId } from "mongodb";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { getSessionUser, hashPassword, requireUser, verifyPassword, type UserDoc } from "@/lib/server/auth";
import { lifetimeSpend } from "@/lib/server/membership";
import { ApiError, BD_PHONE_PATTERN, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { membershipFor } from "@/lib/tiers";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return jsonOk({ user: null, membership: null });
    const spend = await lifetimeSpend(new ObjectId(user.id));
    return jsonOk({ user, membership: membershipFor({ spend, points: user.points ?? 0 }) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const current = await requireUser();
    const body = await readJson<{
      name?: string;
      phone?: string;
      address?: string;
      city?: string;
      area?: string;
      currentPassword?: string;
      newPassword?: string;
    }>(request);

    const db = await getDb();
    if (!db) throw new ApiError(503, "Account service is unavailable right now.");

    const update: Record<string, unknown> = { updatedAt: new Date() };

    if (typeof body.name === "string") {
      const name = cleanString(body.name, 120);
      if (name.length < 3) throw new ApiError(400, "Please enter your full name.");
      update.name = name;
    }
    if (typeof body.phone === "string") {
      const phone = cleanString(body.phone, 20).replace(/[^\d]/g, "");
      if (!BD_PHONE_PATTERN.test(phone)) throw new ApiError(400, "Enter a valid 11-digit mobile number.");
      const taken = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ phone, _id: { $ne: new ObjectId(current.id) } });
      if (taken) throw new ApiError(409, "This mobile number is already used by another account.");
      update.phone = phone;
    }
    if (typeof body.address === "string") update.address = cleanString(body.address, 400);
    if (typeof body.city === "string") update.city = cleanString(body.city, 80);
    if (typeof body.area === "string") update.area = cleanString(body.area, 120);

    if (body.newPassword) {
      if (body.newPassword.length < 8) throw new ApiError(400, "New password must be at least 8 characters long.");
      const user = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ _id: new ObjectId(current.id) });
      if (!user) throw new ApiError(404, "Account not found.");
      if (!body.currentPassword || !(await verifyPassword(body.currentPassword, user.passwordHash))) {
        throw new ApiError(400, "Your current password is incorrect.");
      }
      update.passwordHash = await hashPassword(body.newPassword);
    }

    await db.collection<UserDoc>(COLLECTIONS.users).updateOne({ _id: new ObjectId(current.id) }, { $set: update });

    const user = await getSessionUser();
    if (!user) return jsonOk({ user: null, membership: null });
    const spend = await lifetimeSpend(new ObjectId(user.id));
    return jsonOk({ user, membership: membershipFor({ spend, points: user.points ?? 0 }) });
  } catch (error) {
    return jsonError(error);
  }
}
