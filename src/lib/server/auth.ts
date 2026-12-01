import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { ObjectId } from "mongodb";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { ApiError } from "@/lib/server/http";

export type Role = "customer" | "admin" | "editor";

export type UserDoc = {
  _id: ObjectId;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: Role;
  status: "active" | "blocked";
  address?: string;
  city?: string;
  area?: string;
  /** Reward point balance, credited when orders are placed. */
  points?: number;
  resetTokenHash?: string;
  resetExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  address?: string;
  city?: string;
  area?: string;
  points?: number;
};

const SESSION_COOKIE = "dm_session";
const SESSION_DAYS = 30;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function toSessionUser(user: UserDoc): SessionUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address,
    city: user.city,
    area: user.area,
    points: user.points ?? 0,
  };
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 11);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export async function createSession(user: Pick<UserDoc, "_id" | "role">) {
  const db = await getDb();
  if (!db) throw new ApiError(503, "Account service is unavailable right now.");

  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.collection(COLLECTIONS.sessions).insertOne({
    tokenHash: hashToken(token),
    userId: user._id,
    role: user.role,
    createdAt: now,
    expiresAt,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    if (db) {
      await db.collection(COLLECTIONS.sessions).deleteOne({ tokenHash: hashToken(token) });
    }
  }
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;

  const session = await db.collection(COLLECTIONS.sessions).findOne({ tokenHash: hashToken(token) });
  if (!session) return null;
  if (session.expiresAt instanceof Date && session.expiresAt.getTime() < Date.now()) {
    await db.collection(COLLECTIONS.sessions).deleteOne({ _id: session._id });
    return null;
  }

  const user = (await db
    .collection<UserDoc>(COLLECTIONS.users)
    .findOne({ _id: session.userId as ObjectId })) as UserDoc | null;
  if (!user || user.status !== "active") return null;
  return toSessionUser(user);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, "Please sign in to continue.");
  return user;
}

export async function requireStaff(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin" && user.role !== "editor") {
    throw new ApiError(403, "You do not have access to this area.");
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw new ApiError(403, "Only store owners can do this.");
  }
  return user;
}

/* Simple in-memory throttle for sign-in attempts. Per-instance only, enough to blunt brute force. */
const attempts = new Map<string, { count: number; resetAt: number }>();

export function throttleLogin(key: string, limit = 8, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  entry.count += 1;
  if (entry.count > limit) {
    throw new ApiError(429, "Too many sign-in attempts. Please wait a few minutes.");
  }
}

export function clearLoginThrottle(key: string) {
  attempts.delete(key);
}
