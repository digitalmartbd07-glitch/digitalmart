import { requireStaff } from "@/lib/server/auth";
import { updateOrderStatus } from "@/lib/server/orders";
import { cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";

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
