import { coupons as seedCoupons, deliveryOptions as fallbackDelivery } from "@/lib/data";
import { mergeSettings, type SiteSettings } from "@/lib/site-settings";
import { COLLECTIONS, getDb } from "@/lib/server/db";

export type CouponType = "percent" | "flat" | "shipping";

export type CouponDoc = {
  code: string;
  type: CouponType;
  value: number;
  minSpend: number;
  label: string;
  active: boolean;
  expiresAt?: Date | null;
  usageLimit?: number | null;
  usedCount?: number;
  createdAt: Date;
};

declare global {
  var dmCouponsSeeded: boolean | undefined;
}

async function seedCouponsIfEmpty() {
  const db = await getDb();
  if (!db || global.dmCouponsSeeded) return;
  const count = await db.collection(COLLECTIONS.coupons).estimatedDocumentCount();
  if (count === 0) {
    await db.collection(COLLECTIONS.coupons).insertMany(
      seedCoupons.map((coupon) => ({
        code: coupon.code.toUpperCase(),
        type: coupon.type,
        value: coupon.value,
        minSpend: coupon.minSpend,
        label: coupon.label,
        active: true,
        expiresAt: null,
        createdAt: new Date(),
      }))
    );
  }
  global.dmCouponsSeeded = true;
}

export async function getCoupons(includeInactive = false): Promise<CouponDoc[]> {
  const db = await getDb();
  if (!db) {
    return seedCoupons.map((coupon) => ({
      ...coupon,
      code: coupon.code.toUpperCase(),
      active: true,
      expiresAt: null,
      createdAt: new Date(0),
    }));
  }
  await seedCouponsIfEmpty();
  const filter = includeInactive ? {} : { active: true };
  return (await db
    .collection<CouponDoc>(COLLECTIONS.coupons)
    .find(filter)
    .sort({ createdAt: 1 })
    .toArray()) as CouponDoc[];
}

export async function findCoupon(code: string): Promise<CouponDoc | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const all = await getCoupons(true);
  return all.find((coupon) => coupon.code.toUpperCase() === normalized) ?? null;
}

export function couponDiscount(coupon: CouponDoc | null, subtotal: number) {
  if (!coupon) return { discount: 0, freeShipping: false };
  if ((coupon.usedCount ?? 0) >= (coupon.usageLimit ?? Infinity)) return { discount: 0, freeShipping: false };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { discount: 0, freeShipping: false };
  }
  if (subtotal < coupon.minSpend) return { discount: 0, freeShipping: false };

  if (coupon.type === "percent") {
    return { discount: Math.round((subtotal * coupon.value) / 100), freeShipping: false };
  }
  if (coupon.type === "flat") {
    return { discount: Math.min(coupon.value, subtotal), freeShipping: false };
  }
  return { discount: 0, freeShipping: true };
}

export async function getDeliveryOptions() {
  const db = await getDb();
  if (!db) return fallbackDelivery;

  const doc = await db
    .collection<{ _id: string; data?: unknown }>(COLLECTIONS.content)
    .findOne({ _id: "settings" });
  if (!doc?.data) return fallbackDelivery;
  const settings = mergeSettings(doc.data as Partial<SiteSettings>);
  const delivery = settings.store.delivery;
  return [
    { id: "inside-dhaka", charge: delivery.dhaka },
    { id: "outside-dhaka", charge: delivery.outside },
    { id: "express", charge: delivery.express },
  ];
}
