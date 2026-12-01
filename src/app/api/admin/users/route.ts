import { ObjectId } from "mongodb";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { hashPassword, requireAdmin, requireStaff, type Role } from "@/lib/server/auth";
import { ApiError, EMAIL_PATTERN, jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function GET() {
  try {
    await requireStaff();
    const db = await getDb();
    if (!db) return jsonOk({ users: [] });
    const users = await db
      .collection(COLLECTIONS.users)
      .find({ role: { $in: ["admin", "editor"] } })
      .project({ passwordHash: 0 })
      .sort({ createdAt: 1 })
      .toArray();
    return jsonOk({
      users: users.map((user) => ({
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone ?? "",
        role: user.role,
        status: user.status ?? "active",
        createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : user.createdAt,
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await readJson<{ name?: string; email?: string; phone?: string; password?: string; role?: string }>(request);
    const name = (body.name ?? "").trim();
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const role = (body.role === "editor" ? "editor" : "admin") as Role;

    if (name.length < 2) throw new ApiError(400, "Enter a name for the team member.");
    if (!EMAIL_PATTERN.test(email)) throw new ApiError(400, "Enter a valid email address.");
    if (password.length < 8) throw new ApiError(400, "Password must be at least 8 characters long.");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    const taken = await db.collection(COLLECTIONS.users).findOne({ email });
    if (taken) throw new ApiError(409, "A user with this email already exists.");

    const now = new Date();
    const result = await db.collection(COLLECTIONS.users).insertOne({
      name,
      email,
      phone: (body.phone ?? "").trim(),
      passwordHash: await hashPassword(password),
      role,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    return jsonOk({ id: result.insertedId.toString() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await readJson<{ id?: string; name?: string; role?: string; status?: string; password?: string }>(request);
    if (!body.id || !ObjectId.isValid(body.id)) throw new ApiError(400, "Invalid user id.");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (body.name) update.name = body.name.trim().slice(0, 120);
    if (body.role === "admin" || body.role === "editor") update.role = body.role;
    if (body.status === "active" || body.status === "blocked") update.status = body.status;
    if (body.password) {
      if (body.password.length < 8) throw new ApiError(400, "Password must be at least 8 characters long.");
      update.passwordHash = await hashPassword(body.password);
    }

    if (body.id === admin.id && (body.status === "blocked" || body.role === "editor")) {
      throw new ApiError(400, "You cannot block or demote your own account.");
    }

    const result = await db.collection(COLLECTIONS.users).updateOne({ _id: new ObjectId(body.id) }, { $set: update });
    if (result.matchedCount === 0) throw new ApiError(404, "Team member not found.");

    if (body.status === "blocked" || body.password) {
      await db.collection(COLLECTIONS.sessions).deleteMany({ userId: new ObjectId(body.id) });
    }
    return jsonOk({});
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin();
    const url = new URL(request.url);
    const id = url.searchParams.get("id") ?? "";
    if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid user id.");
    if (id === admin.id) throw new ApiError(400, "You cannot delete your own account.");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    const result = await db.collection(COLLECTIONS.users).deleteOne({ _id: new ObjectId(id), role: { $in: ["admin", "editor"] } });
    if (result.deletedCount === 0) throw new ApiError(404, "Team member not found.");
    await db.collection(COLLECTIONS.sessions).deleteMany({ userId: new ObjectId(id) });
    return jsonOk({});
  } catch (error) {
    return jsonError(error);
  }
}
