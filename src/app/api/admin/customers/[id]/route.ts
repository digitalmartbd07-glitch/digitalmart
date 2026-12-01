import { ObjectId } from "mongodb";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { ApiError, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid customer id.");
    const body = await readJson<{ status?: string; name?: string; phone?: string }>(request);

    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (body.status) {
      if (!["active", "blocked"].includes(body.status)) throw new ApiError(400, "Invalid account status.");
      update.status = body.status;
    }
    if (typeof body.name === "string" && body.name.trim()) update.name = cleanString(body.name, 120);
    if (typeof body.phone === "string") update.phone = cleanString(body.phone, 20).replace(/[^\d]/g, "");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    const result = await db
      .collection(COLLECTIONS.users)
      .updateOne({ _id: new ObjectId(id), role: "customer" }, { $set: update });
    if (result.matchedCount === 0) throw new ApiError(404, "Customer not found.");

    if (body.status === "blocked") {
      await db.collection(COLLECTIONS.sessions).deleteMany({ userId: new ObjectId(id) });
    }
    return jsonOk({});
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireAdmin();
    const { id } = await params;
    if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid customer id.");
    const userId = new ObjectId(id);
    if (String(staff.id) === id) throw new ApiError(400, "You cannot delete your own account.");

    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    const result = await db.collection(COLLECTIONS.users).deleteOne({ _id: userId, role: "customer" });
    if (result.deletedCount === 0) throw new ApiError(404, "Customer not found.");

    await db.collection(COLLECTIONS.sessions).deleteMany({ userId });
    return jsonOk({});
  } catch (error) {
    return jsonError(error);
  }
}
