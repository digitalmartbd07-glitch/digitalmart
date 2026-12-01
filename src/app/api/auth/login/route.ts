import { COLLECTIONS, getDb } from "@/lib/server/db";
import { after } from "next/server";
import { deliverNotification, notifyLogin } from "@/lib/server/notifications";
import {
  clearLoginThrottle,
  createSession,
  throttleLogin,
  toSessionUser,
  verifyPassword,
  type UserDoc,
} from "@/lib/server/auth";
import { ApiError, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { membershipForUser } from "@/lib/server/membership";
import { clientMeta } from "@/lib/server/visits";
import { isIpBlocked, recordSecurityEvent, respondToSignInAbuse } from "@/lib/server/security";

export async function POST(request: Request) {
  try {
    const body = await readJson<{ identifier?: string; password?: string }>(request);
    const identifier = cleanString(body.identifier, 160).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    if (!identifier || !password) throw new ApiError(400, "Enter your email or mobile number and password.");

    const meta = clientMeta(request.headers);
    const ip = meta.ip || "local";

    if (await isIpBlocked(ip)) {
      after(() => recordSecurityEvent({ type: "blocked", meta, email: identifier, path: "/api/auth/login" }));
      throw new ApiError(403, "This network has been blocked. Please contact support.");
    }

    try {
      throttleLogin(`${ip}:${identifier}`);
    } catch (throttleError) {
      after(() => {
        recordSecurityEvent({ type: "throttled", meta, email: identifier, path: "/api/auth/login" });
        respondToSignInAbuse({ ip, meta, email: identifier });
      });
      throw throttleError;
    }

    const db = await getDb();
    if (!db) throw new ApiError(503, "Sign-in is unavailable right now.");

    const users = db.collection<UserDoc>(COLLECTIONS.users);
    const phone = identifier.replace(/[^\d]/g, "");
    const user =
      (await users.findOne({ email: identifier })) ??
      (phone.length >= 11 ? await users.findOne({ phone }) : null);

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      after(() => {
        recordSecurityEvent({ type: "login-failed", meta, email: identifier, path: "/api/auth/login" });
        respondToSignInAbuse({ ip, meta, email: identifier });
      });
      throw new ApiError(401, "Incorrect email or password. Please try again.");
    }
    if (user.status !== "active") {
      after(() => recordSecurityEvent({ type: "login-blocked", meta, email: identifier, path: "/api/auth/login" }));
      throw new ApiError(403, "This account has been blocked. Please contact support.");
    }

    clearLoginThrottle(`${ip}:${identifier}`);
    await createSession(user);
    const notificationId = await notifyLogin(
      { name: user.name, email: user.email, phone: user.phone, role: user.role },
      ip
    );
    if (notificationId) after(() => deliverNotification(notificationId));
    after(() => recordSecurityEvent({ type: "login-success", meta, email: user.email, path: "/api/auth/login" }));
    const membership = user.role === "customer" ? await membershipForUser(user) : null;
    return jsonOk({ user: toSessionUser(user), membership });
  } catch (error) {
    return jsonError(error);
  }
}
