export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending confirmation",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

export type PaymentStatus = "unpaid" | "verifying" | "paid" | "refunded";

export type OrderCustomer = {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  area: string;
  note: string;
};

export type OrderItem = {
  slug: string;
  productId: string;
  name: string;
  price: number;
  qty: number;
  image: string;
  /** Reward points carried by one unit at the time of purchase. */
  points?: number;
};

export type ClientOrder = {
  id: string;
  orderNumber: string;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  delivery: { id: string; label: string; eta: string; charge: number };
  payment: { method: string; label: string; trxId: string | null; status: PaymentStatus };
  total: number;
  status: OrderStatus;
  adminNote: string;
  statusHistory: { status: OrderStatus; note: string; at: string; by: string }[];
  pointsEarned?: number;
  createdAt: string;
  updatedAt: string;
};
