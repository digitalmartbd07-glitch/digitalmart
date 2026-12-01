import { COLLECTIONS, getDb } from "@/lib/server/db";
import { after } from "next/server";
import { deliverNotification, notifyRegistration } from "@/lib/server/notifications";
import { createSession, hashPassword, throttleLogin, toSessionUser, type UserDoc } from "@/lib/server/auth";
import { ApiError, BD_PHONE_PATTERN, EMAIL_PATTERN, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { clientMeta } from "@/lib/server/visits";
import { isIpBlocked, recordSecurityEvent } from "@/lib/server/security";
import { membershipFor } from "@/lib/tiers";

export async function POST(request: Request) {
  try {
    const meta = clientMeta(request.headers);
    const ip = meta.ip || "local";
    if (await isIpBlocked(ip)) throw new ApiError(403, "This network has been blocked. Please contact support.");
    throttleLogin(`register:${ip}`, 5, 60 * 60 * 1000);
    const body = await readJson<{ name?: string; email?: string; phone?: string; password?: string }>(request);
    const name = cleanString(body.name, 120);
    const email = cleanString(body.email, 160).toLowerCase();
    const phone = cleanString(body.phone, 20).replace(/[^\d]/g, "");
    const password = typeof body.password === "string" ? body.password : "";

    if (name.length < 3) throw new ApiError(400, "Please enter your full name.");
    if (!EMAIL_PATTERN.test(email)) throw new ApiError(400, "Enter a valid email address.");
    if (!BD_PHONE_PATTERN.test(phone)) throw new ApiError(400, "Enter a valid 11-digit mobile number.");
    if (password.length < 8) throw new ApiError(400, "Password must be at least 8 characters long.");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Account service is unavailable right now.");

    const existing = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ email });
    if (existing) throw new ApiError(409, "An account with this email already exists. Please sign in instead.");

    const phoneTaken = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ phone });
    if (phoneTaken) throw new ApiError(409, "An account with this mobile number already exists. Please sign in instead.");

    const now = new Date();
    const doc = {
      name,
      email,
      phone,
      passwordHash: await hashPassword(password),
      role: "customer" as const,
      status: "active" as const,
      createdAt: now,
      updatedAt: now,
    };
    const result = await db.collection(COLLECTIONS.users).insertOne(doc);
    await createSession({ _id: result.insertedId, role: "customer" });
    const notificationId = await notifyRegistration({ name, email, phone });
    if (notificationId) after(() => deliverNotification(notificationId));
    after(() =>
      recordSecurityEvent({ type: "registered", meta: clientMeta(request.headers), email, path: "/api/auth/register" })
    );

    return jsonOk({ user: toSessionUser({ ...doc, _id: result.insertedId }), membership: membershipFor({}) });
  } catch (error) {
    return jsonError(error);
  }
}
