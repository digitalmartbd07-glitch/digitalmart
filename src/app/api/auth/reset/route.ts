import { createHash } from "node:crypto";
import { after } from "next/server";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { createSession, hashPassword, toSessionUser, type UserDoc } from "@/lib/server/auth";
import { membershipForUser } from "@/lib/server/membership";
import { recordSecurityEvent } from "@/lib/server/security";
import { ApiError, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { clientMeta } from "@/lib/server/visits";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function POST(request: Request) {
  try {
    const body = await readJson<{ token?: string; password?: string }>(request);
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!token) throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.");
    if (password.length < 8) throw new ApiError(400, "Password must be at least 8 characters long.");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Password reset is unavailable right now.");

    const users = db.collection<UserDoc>(COLLECTIONS.users);
    const user = await users.findOne({
      resetTokenHash: hashToken(token),
      resetExpiresAt: { $gt: new Date() },
    });
    if (!user) throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.");
    if (user.status !== "active") throw new ApiError(403, "This account has been blocked. Please contact support.");

    await users.updateOne(
      { _id: user._id },
      {
        $set: { passwordHash: await hashPassword(password), updatedAt: new Date() },
        $unset: { resetTokenHash: "", resetExpiresAt: "" },
      }
    );
    await db.collection(COLLECTIONS.sessions).deleteMany({ userId: user._id });
    await createSession(user);

    after(() =>
      recordSecurityEvent({
        type: "password-reset",
        meta: clientMeta(request.headers),
        email: user.email,
        path: "/api/auth/reset",
      })
    );

    const membership = user.role === "customer" ? await membershipForUser(user) : null;
    return jsonOk({ user: toSessionUser(user), membership });
  } catch (error) {
    return jsonError(error);
  }
}
