import { randomBytes } from "node:crypto";
import { after } from "next/server";
import type { ObjectId } from "mongodb";
import { deliveryOptions as fallbackDelivery } from "@/lib/data";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { couponDiscount, findCoupon, getDeliveryOptions, type CouponDoc } from "@/lib/server/coupons";
import { decrementStock, getCatalogState, findCatalogProduct, restoreStock } from "@/lib/server/catalog-store";
import { ApiError, BD_PHONE_PATTERN, EMAIL_PATTERN, cleanString } from "@/lib/server/http";
import { getPointSettings } from "@/lib/server/point-store";
import {
  deliverNotification,
  notifyNewOrder,
  notifyOrderStatusChange,
  type OrderSummary,
} from "@/lib/server/notifications";

import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type ClientOrder,
  type OrderCustomer,
  type OrderItem,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/order-types";

export { ORDER_STATUSES, ORDER_STATUS_LABELS };
export type { ClientOrder, OrderCustomer, OrderItem, OrderStatus, PaymentStatus };

export const PAYMENT_METHODS = {
  cod: "Cash on Delivery",
  bkash: "bKash",
  nagad: "Nagad",
  rocket: "Rocket",
} as const;

export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export type OrderDoc = {
  _id?: ObjectId;
  orderNumber: string;
  userId: ObjectId | null;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  delivery: { id: string; label: string; eta: string; charge: number };
  payment: { method: PaymentMethod; label: string; trxId: string | null; status: PaymentStatus };
  total: number;
  status: OrderStatus;
  adminNote: string;
  pointsEarned?: number;
  pointsReversed?: boolean;
  stockRestored?: boolean;
  statusHistory: { status: OrderStatus; note: string; at: Date; by: string }[];
  createdAt: Date;
  updatedAt: Date;
};

export function toClientOrder(doc: OrderDoc): ClientOrder {
  return {
    orderNumber: doc.orderNumber,
    customer: doc.customer,
    items: doc.items,
    subtotal: doc.subtotal,
    discount: doc.discount,
    couponCode: doc.couponCode,
    delivery: doc.delivery,
    payment: doc.payment,
    total: doc.total,
    status: doc.status,
    adminNote: doc.adminNote,
    pointsEarned: doc.pointsEarned ?? 0,
    statusHistory: (doc.statusHistory ?? []).map((entry) => ({ ...entry, at: new Date(entry.at).toISOString() })),
    id: doc._id ? doc._id.toString() : doc.orderNumber,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

type CreateOrderInput = {
  items?: { slug?: string; qty?: number }[];
  customer?: Partial<OrderCustomer>;
  delivery?: string;
  payment?: string;
  couponCode?: string;
  trxId?: string;
};

export type CreateOrderResult = {
  orderNumber: string;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  email: string;
};

const randomSuffix = () => randomBytes(3).toString("hex").slice(0, 4).toUpperCase();

function makeOrderNumber(now = new Date()) {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `DM-${yy}${mm}${dd}-${randomSuffix()}`;
}

export async function createOrder(input: CreateOrderInput, userId: ObjectId | null, email: string): Promise<CreateOrderResult> {
  const db = await getDb();
  if (!db) throw new ApiError(503, "Ordering is temporarily unavailable. Please call our hotline.");

  const name = cleanString(input.customer?.name, 120);
  const phone = cleanString(input.customer?.phone, 20).replace(/[^\d+]/g, "");
  const emailInput = cleanString(input.customer?.email, 160).toLowerCase();
  const address = cleanString(input.customer?.address, 400);
  const city = cleanString(input.customer?.city, 80);
  const area = cleanString(input.customer?.area, 120);
  const note = cleanString(input.customer?.note, 500);

  if (name.length < 3) throw new ApiError(400, "Please enter your full name.");
  if (!BD_PHONE_PATTERN.test(phone)) throw new ApiError(400, "Enter a valid 11-digit mobile number.");
  if (address.length < 10) throw new ApiError(400, "Please enter a complete delivery address.");
  if (city.length < 2) throw new ApiError(400, "Please enter your city or district.");
  if (emailInput && !EMAIL_PATTERN.test(emailInput)) throw new ApiError(400, "Enter a valid email address.");

  const paymentMethod = (input.payment ?? "cod") as PaymentMethod;
  if (!(paymentMethod in PAYMENT_METHODS)) {
    throw new ApiError(400, "This payment method is not available yet. Please choose cash on delivery.");
  }
  const trxId = cleanString(input.trxId, 60);
  if (paymentMethod !== "cod" && trxId.length < 6) {
    throw new ApiError(400, "Enter the transaction ID from your payment SMS.");
  }

  const rawLines = Array.isArray(input.items) ? input.items : [];
  const quantities = new Map<string, number>();
  for (const line of rawLines) {
    const slug = cleanString(line?.slug, 120);
    const qty = Number(line?.qty);
    if (!slug || !Number.isFinite(qty) || qty < 1) continue;
    quantities.set(slug, Math.min((quantities.get(slug) ?? 0) + Math.floor(qty), 20));
  }
  if (quantities.size === 0) throw new ApiError(400, "Your cart is empty.");

  const catalog = await getCatalogState();
  const items: OrderItem[] = [];
  for (const [slug, qty] of quantities) {
    const product = catalog.products.find((entry) => entry.slug === slug);
    if (!product) throw new ApiError(400, `One of the products is no longer available (${slug}).`);
    if (product.active === false) throw new ApiError(400, `${product.name} is no longer available.`);
    if (product.callForPrice) throw new ApiError(400, `${product.name} is priced on request. Please call our hotline.`);
    if (product.stockStatus !== "in-stock" || product.stock < qty) {
      throw new ApiError(400, `Only ${Math.max(product.stock, 0)} unit(s) of ${product.name} are in stock.`);
    }
    items.push({
      slug: product.slug,
      productId: product.id,
      name: product.name,
      price: product.price,
      qty,
      image: product.images[0] ?? "",
      points: product.rewardPoints ?? 0,
    });
  }

  const pointsEnabled = (await getPointSettings()).enabled;
  const pointsEarned = pointsEnabled
    ? items.reduce((sum, item) => sum + (item.points ?? 0) * item.qty, 0)
    : 0;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  let coupon: CouponDoc | null = null;
  if (input.couponCode) {
    coupon = await findCoupon(input.couponCode);
    if (!coupon || !coupon.active) throw new ApiError(400, "This coupon code is not valid.");
  }
  const { discount, freeShipping } = couponDiscount(coupon, subtotal);
  if (input.couponCode && discount === 0 && !freeShipping) {
    throw new ApiError(400, `This coupon needs a minimum order of ৳${coupon?.minSpend.toLocaleString("en-US")}.`);
  }

  const deliveryChoices = await getDeliveryOptions();
  const deliveryId = cleanString(input.delivery, 30) || "inside-dhaka";
  const deliveryChoice = deliveryChoices.find((choice) => choice.id === deliveryId);
  if (!deliveryChoice) throw new ApiError(400, "Choose a valid delivery option.");
  const deliveryMeta = fallbackDelivery.find((choice) => choice.id === deliveryId);
  const deliveryCharge = freeShipping ? 0 : deliveryChoice.charge;

  const total = Math.max(0, subtotal - discount) + deliveryCharge;
  const paymentStatus: PaymentStatus = paymentMethod === "cod" ? "unpaid" : "verifying";
  const status: OrderStatus = "pending";
  const now = new Date();

  const stockLines = items.map((item) => ({ slug: item.slug, qty: item.qty }));
  try {
    await decrementStock(stockLines);
  } catch {
    throw new ApiError(409, "Some items just went out of stock. Please review your cart.");
  }

  const baseDoc = {
    userId,
    customer: { name, phone, email: emailInput, address, city, area, note },
    items,
    subtotal,
    discount,
    couponCode: coupon ? coupon.code : null,
    delivery: {
      id: deliveryId,
      label: deliveryMeta?.label ?? deliveryId,
      eta: deliveryMeta?.eta ?? "",
      charge: deliveryCharge,
    },
    payment: {
      method: paymentMethod,
      label: PAYMENT_METHODS[paymentMethod],
      trxId: trxId || null,
      status: paymentStatus,
    },
    total,
    status,
    adminNote: "",
    pointsEarned,
    statusHistory: [{ status, note: "Order placed", at: now, by: "customer" }],
    createdAt: now,
    updatedAt: now,
  } satisfies Omit<OrderDoc, "orderNumber">;

  let orderNumber = makeOrderNumber(now);
  let inserted = false;
  for (let attempt = 0; attempt < 5 && !inserted; attempt += 1) {
    try {
      await db.collection<OrderDoc>(COLLECTIONS.orders).insertOne({ ...baseDoc, orderNumber });
      inserted = true;
    } catch (error) {
      const duplicate = typeof error === "object" && error !== null && "code" in error && (error as { code?: number }).code === 11000;
      if (!duplicate) {
        await restoreStock(stockLines);
        throw error;
      }
      orderNumber = makeOrderNumber(now);
    }
  }
  if (!inserted) {
    await restoreStock(stockLines);
    throw new ApiError(500, "Could not place the order. Please try again.");
  }

  if (coupon) {
    await db
      .collection(COLLECTIONS.coupons)
      .updateOne({ code: coupon.code }, { $inc: { usedCount: 1 } });
  }

  if (userId && pointsEarned > 0) {
    await db.collection(COLLECTIONS.users).updateOne({ _id: userId }, { $inc: { points: pointsEarned } });
  }

  const notificationId = await notifyNewOrder({
    orderNumber,
    customer: { name, email: emailInput, phone, address, city, area, note },
    items: items.map((item) => ({ name: item.name, qty: item.qty, price: item.price })),
    subtotal,
    discount,
    couponCode: coupon ? coupon.code : null,
    delivery: {
      label: deliveryMeta?.label ?? deliveryId,
      eta: deliveryMeta?.eta ?? "",
      charge: deliveryCharge,
    },
    payment: { label: PAYMENT_METHODS[paymentMethod], trxId: trxId || null, status: paymentStatus },
    total,
    status,
    createdAt: now.toISOString(),
  });
  if (notificationId) after(() => deliverNotification(notificationId));

  return { orderNumber, total, status, paymentStatus, email: emailInput || email };
}

export async function listOrdersForUser(userId: ObjectId): Promise<ClientOrder[]> {
  const db = await getDb();
  if (!db) return [];
  const orders = (await db
    .collection<OrderDoc>(COLLECTIONS.orders)
    .find({ userId })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray()) as OrderDoc[];
  return orders.map(toClientOrder);
}

export async function findOrderByNumber(orderNumber: string): Promise<OrderDoc | null> {
  const db = await getDb();
  if (!db) return null;
  return (await db
    .collection<OrderDoc>(COLLECTIONS.orders)
    .findOne({ orderNumber: orderNumber.trim().toUpperCase() })) as OrderDoc | null;
}

export async function trackOrder(orderNumber: string, phone: string) {
  const order = await findOrderByNumber(orderNumber);
  if (!order) return null;
  const normalized = phone.replace(/[^\d]/g, "");
  if (order.customer.phone.replace(/[^\d]/g, "") !== normalized) return null;
  return toClientOrder(order);
}

export async function listOrdersAdmin(options: {
  status?: string;
  q?: string;
  limit?: number;
  skip?: number;
  from?: Date;
  to?: Date;
}) {
  const db = await getDb();
  if (!db) return { orders: [] as ClientOrder[], total: 0 };
  const filter: Record<string, unknown> = {};
  if (options.status && options.status !== "all") filter.status = options.status;
  if (options.from || options.to) {
    filter.createdAt = {
      ...(options.from ? { $gte: options.from } : {}),
      ...(options.to ? { $lte: options.to } : {}),
    };
  }
  if (options.q) {
    const q = options.q.trim();
    const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ orderNumber: pattern }, { "customer.phone": pattern }, { "customer.name": pattern }];
  }
  const collection = db.collection<OrderDoc>(COLLECTIONS.orders);
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
  const skip = Math.max(options.skip ?? 0, 0);
  const [orders, total] = await Promise.all([
    collection.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    collection.countDocuments(filter),
  ]);
  return { orders: (orders as OrderDoc[]).map(toClientOrder), total };
}

export async function updateOrderStatus(
  orderNumber: string,
  input: { status?: string; adminNote?: string; paymentStatus?: string },
  actor: string
) {
  const db = await getDb();
  if (!db) throw new ApiError(503, "Database is not configured.");
  const order = await findOrderByNumber(orderNumber);
  if (!order) throw new ApiError(404, "Order not found.");

  const update: Record<string, unknown> = { updatedAt: new Date() };
  let newStatus: OrderStatus | null = null;

  if (input.status) {
    if (!ORDER_STATUSES.includes(input.status as OrderStatus)) throw new ApiError(400, "Unknown order status.");
    newStatus = input.status as OrderStatus;
    update.status = newStatus;
  }
  if (input.paymentStatus) {
    if (!["unpaid", "verifying", "paid", "refunded"].includes(input.paymentStatus)) {
      throw new ApiError(400, "Unknown payment status.");
    }
    update["payment.status"] = input.paymentStatus;
  }
  if (typeof input.adminNote === "string") update.adminNote = cleanString(input.adminNote, 1000);

  const historyNote = (input.adminNote ?? "").trim();
  if (newStatus && newStatus !== order.status) {
    const history = order.statusHistory ?? [];
    history.push({ status: newStatus, note: historyNote, at: new Date(), by: actor });
    update.statusHistory = history;
    if (newStatus === "delivered" && order.payment.method === "cod") {
      update["payment.status"] = "paid";
    }
    if ((newStatus === "cancelled" || newStatus === "returned") && !order.stockRestored) {
      await restoreStock(order.items.map((item) => ({ slug: item.slug, qty: item.qty })));
      update.stockRestored = true;
    }
    if (
      (newStatus === "cancelled" || newStatus === "returned") &&
      !order.pointsReversed &&
      order.userId &&
      (order.pointsEarned ?? 0) > 0
    ) {
      await db
        .collection(COLLECTIONS.users)
        .updateOne({ _id: order.userId }, { $inc: { points: -(order.pointsEarned ?? 0) } });
      update.pointsReversed = true;
    }
  }

  await db.collection<OrderDoc>(COLLECTIONS.orders).updateOne({ orderNumber: order.orderNumber }, { $set: update });

  if (newStatus && newStatus !== order.status) {
    const summary: OrderSummary = {
      orderNumber: order.orderNumber,
      customer: order.customer,
      items: order.items.map((item) => ({ name: item.name, qty: item.qty, price: item.price })),
      subtotal: order.subtotal,
      discount: order.discount,
      couponCode: order.couponCode,
      delivery: { label: order.delivery.label, eta: order.delivery.eta, charge: order.delivery.charge },
      payment: {
        label: order.payment.label,
        trxId: order.payment.trxId,
        status: (update["payment.status"] as string) ?? order.payment.status,
      },
      total: order.total,
      status: newStatus,
      createdAt: new Date(order.createdAt).toISOString(),
    };
    const notificationId = await notifyOrderStatusChange(summary, order.status, newStatus, actor, historyNote);
    if (notificationId) after(() => deliverNotification(notificationId));
  }

  return toClientOrder({ ...order, ...(update as Partial<OrderDoc>) });
}

export async function orderStats() {
  const db = await getDb();
  if (!db) {
    return { total: 0, pending: 0, shipped: 0, delivered: 0, revenue: 0, today: 0, customers: 0, products: 0 };
  }
  const collection = db.collection<OrderDoc>(COLLECTIONS.orders);
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const catalog = await getCatalogState();
  const [total, pending, shipped, delivered, revenueAgg, today, customers] = await Promise.all([
    collection.countDocuments({}),
    collection.countDocuments({ status: { $in: ["pending", "confirmed", "processing", "packed"] } }),
    collection.countDocuments({ status: "shipped" }),
    collection.countDocuments({ status: "delivered" }),
    collection
      .aggregate<{ total: number }>([{ $match: { status: { $ne: "cancelled" } } }, { $group: { _id: null, total: { $sum: "$total" } } }])
      .toArray(),
    collection.countDocuments({ createdAt: { $gte: startOfDay } }),
    (await getDb())?.collection(COLLECTIONS.users).countDocuments({ role: "customer" }) ?? 0,
  ]);
  return {
    total,
    pending,
    shipped,
    delivered,
    revenue: revenueAgg[0]?.total ?? 0,
    today,
    customers,
    products: catalog.products.length,
  };
}

export async function newArrivalsFromCatalog(limit = 5) {
  const catalog = await getCatalogState();
  return [...catalog.products]
    .filter((product) => product.active !== false)
    .sort((a, b) => b.price - a.price)
    .slice(0, limit);
}

export { findCatalogProduct };
