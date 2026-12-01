import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { throttleLogin, type UserDoc } from "@/lib/server/auth";
import { deliverNotification, notifyPasswordReset } from "@/lib/server/notifications";
import { ApiError, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { clientMeta } from "@/lib/server/visits";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const RESET_MINUTES = 60;

export async function POST(request: Request) {
  try {
    const body = await readJson<{ identifier?: string }>(request);
    const identifier = cleanString(body.identifier, 160).toLowerCase();
    if (!identifier) throw new ApiError(400, "Enter the email or mobile number on your account.");

    const ip = clientMeta(request.headers).ip || "local";
    try {
      throttleLogin(`reset:${ip}:${identifier}`, 5);
    } catch {
      throw new ApiError(429, "Too many reset requests. Please wait a few minutes.");
    }

    const db = await getDb();
    if (!db) throw new ApiError(503, "Password reset is unavailable right now.");

    const users = db.collection<UserDoc>(COLLECTIONS.users);
    const phone = identifier.replace(/[^\d]/g, "");
    const user =
      (await users.findOne({ email: identifier })) ??
      (phone.length >= 11 ? await users.findOne({ phone }) : null);

    if (user && user.status === "active") {
      const token = randomBytes(32).toString("base64url");
      await users.updateOne(
        { _id: user._id },
        {
          $set: {
            resetTokenHash: hashToken(token),
            resetExpiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
            updatedAt: new Date(),
          },
        }
      );

      const base = (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
      const resetUrl = `${base}/login/reset?token=${encodeURIComponent(token)}`;
      const notificationId = await notifyPasswordReset(
        { name: user.name, email: user.email, phone: user.phone },
        resetUrl
      );
      if (notificationId) after(() => deliverNotification(notificationId));
    }

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
