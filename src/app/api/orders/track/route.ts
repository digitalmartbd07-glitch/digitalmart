import { findOrderByNumber, toClientOrder, trackOrder } from "@/lib/server/orders";
import { getSessionUser } from "@/lib/server/auth";
import { ApiError, cleanString, jsonError, jsonOk } from "@/lib/server/http";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const orderNumber = cleanString(url.searchParams.get("order"), 40);
    const phone = cleanString(url.searchParams.get("phone"), 20);
    if (!orderNumber) throw new ApiError(400, "Enter your order number.");

    const user = await getSessionUser();
    if (user && user.role !== "customer") {
      const order = await findOrderByNumber(orderNumber);
      if (order) return jsonOk({ order: toClientOrder(order) });
    }

    if (phone) {
      const order = await trackOrder(orderNumber, phone);
      if (!order) throw new ApiError(404, "No order found with this number and mobile number.");
      return jsonOk({ order });
    }

    if (!user) throw new ApiError(400, "Enter the mobile number used for the order.");
    const order = await findOrderByNumber(orderNumber);
    if (!order || !order.userId || order.userId.toString() !== user.id) {
      throw new ApiError(404, "No order found in your account with this number.");
    }
    return jsonOk({ order: toClientOrder(order) });
  } catch (error) {
    return jsonError(error);
  }
}
