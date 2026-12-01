import { requireStaff } from "@/lib/server/auth";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { updateOrderStatus } from "@/lib/server/orders";
import { ApiError, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaff();
    const { id } = await params;
    const body = await readJson<{ status?: string; adminNote?: string; paymentStatus?: string }>(request);
    const order = await updateOrderStatus(
      cleanString(decodeURIComponent(id), 40),
      { status: body.status, adminNote: body.adminNote, paymentStatus: body.paymentStatus },
      staff.name || staff.email
    );
    return jsonOk({ order });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireStaff();
    const { id } = await params;
    const orderNumber = cleanString(decodeURIComponent(id), 40);
    if (!orderNumber) throw new ApiError(400, "Missing order number.");
    const db = await getDb();
    if (!db) throw new ApiError(503, "Database is not configured.");
    const result = await db.collection(COLLECTIONS.orders).deleteOne({ orderNumber });
    if (result.deletedCount === 0) throw new ApiError(404, "Order not found.");
    return jsonOk({});
  } catch (error) {
    return jsonError(error);
  }
}
