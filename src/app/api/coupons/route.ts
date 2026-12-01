import { getCoupons } from "@/lib/server/coupons";
import { jsonError, jsonOk } from "@/lib/server/http";

export async function GET() {
  try {
    const coupons = await getCoupons();
    return jsonOk({
      coupons: coupons.map((coupon) => ({
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minSpend: coupon.minSpend,
        label: coupon.label,
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
