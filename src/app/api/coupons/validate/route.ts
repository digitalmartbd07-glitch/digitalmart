import { couponDiscount, findCoupon } from "@/lib/server/coupons";
import { ApiError, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function POST(request: Request) {
  try {
    const body = await readJson<{ code?: string; subtotal?: number }>(request);
    const code = cleanString(body.code, 40).toUpperCase();
    const subtotal = Number(body.subtotal);
    if (!code) throw new ApiError(400, "Enter a coupon code.");
    if (!Number.isFinite(subtotal) || subtotal <= 0) throw new ApiError(400, "Add products to your cart first.");

    const coupon = await findCoupon(code);
    if (!coupon || !coupon.active) throw new ApiError(404, "This coupon code is not valid.");
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      throw new ApiError(400, "This coupon has expired.");
    }
    if (subtotal < coupon.minSpend) {
      throw new ApiError(400, `This coupon needs a minimum order of ৳${coupon.minSpend.toLocaleString("en-US")}.`);
    }

    const { discount, freeShipping } = couponDiscount(coupon, subtotal);
    return jsonOk({ coupon: { code: coupon.code, label: coupon.label, type: coupon.type, discount, freeShipping } });
  } catch (error) {
    return jsonError(error);
  }
}
