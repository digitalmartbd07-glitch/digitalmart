"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock3, MapPin, PackageCheck, Phone, Truck } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { brand } from "@/lib/brand";
import { formatBDT } from "@/lib/data";
import { fbTrack } from "@/lib/facebook-pixel";
import { gaTrack } from "@/lib/google-analytics";
import { ORDER_STATUS_LABELS, type ClientOrder } from "@/lib/order-types";

function SuccessContent() {
  const params = useSearchParams();
  const orderId = params.get("order") ?? "";
  const [order, setOrder] = useState<ClientOrder | null>(() => {
    if (!orderId || typeof window === "undefined") return null;
    try {
      const raw = window.sessionStorage.getItem("dm_last_order");
      if (!raw) return null;
      const cached = JSON.parse(raw) as ClientOrder;
      return cached?.orderNumber === orderId ? cached : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(orderId));
  const purchaseTracked = useRef(false);

  useEffect(() => {
    if (purchaseTracked.current || !order) return;
    purchaseTracked.current = true;
    fbTrack("Purchase", {
      content_ids: order.items.map((item) => item.slug),
      num_items: order.items.reduce((sum, item) => sum + item.qty, 0),
      content_type: "product",
      value: order.total,
      currency: "BDT",
      order_id: order.orderNumber,
    });
    gaTrack("purchase", {
      transaction_id: order.orderNumber,
      currency: "BDT",
      value: order.total,
      items: order.items.map((item) => ({
        item_id: item.slug,
        item_name: item.name,
        price: item.price,
        quantity: item.qty,
      })),
    });
  }, [order]);

  useEffect(() => {
    if (!orderId) return;
    apiFetch<{ order: ClientOrder }>(`/api/orders/track?order=${encodeURIComponent(orderId)}`)
      .then((body) => setOrder(body.order))
      .catch(() => {
        /* guest without a session — the cached snapshot above is enough */
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading && !order) {
    return <div className="container-page py-10"><div className="mx-auto h-80 max-w-2xl animate-pulse rounded-2xl bg-ink-100" /></div>;
  }

  return (
    <div className="container-page py-6">
      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white">
          <div className="relative overflow-hidden bg-[linear-gradient(120deg,#0b1224,#0a2a6b_60%,#1157ff)] px-6 py-7 text-center text-white">
            <div className="pointer-events-none absolute -left-10 -top-14 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-400/20 ring-4 ring-emerald-400/20">
              <CheckCircle2 size={30} className="text-emerald-300" />
            </span>
            <h1 className="relative mt-3 font-display text-[24px] font-extrabold tracking-tight sm:text-[28px]">
              Order placed successfully
            </h1>
            <p className="relative mt-1 text-[12px] text-white/60">
              Thank you! We&apos;ve received your order and will call you shortly to confirm it.
            </p>
            {orderId && (
              <p className="relative mt-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11.5px] font-semibold">
                Order ID <span className="font-mono text-white">{orderId}</span>
              </p>
            )}
          </div>

          {order ? (
            <div className="p-4 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-ink-100 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                    <Clock3 size={12} /> Status
                  </p>
                  <p className="mt-1 text-[12px] font-bold text-ink-900">{ORDER_STATUS_LABELS[order.status]}</p>
                </div>
                <div className="rounded-xl border border-ink-100 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                    <Truck size={12} /> Payment
                  </p>
                  <p className="mt-1 text-[12px] font-bold text-ink-900">{order.payment.label}</p>
                </div>
                <div className="rounded-xl border border-ink-100 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                    <PackageCheck size={12} /> Total
                  </p>
                  <p className="mt-1 text-[12px] font-bold text-ink-900">{formatBDT(order.total)}</p>
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-ink-100 p-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                  <MapPin size={12} /> Deliver to
                </p>
                <p className="text-[12px] font-bold text-ink-900">{order.customer.name}</p>
                <p className="text-[11px] text-ink-500">
                  {order.customer.address}
                  {order.customer.area ? `, ${order.customer.area}` : ""}, {order.customer.city}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-500">
                  <Phone size={11} /> {order.customer.phone}
                </p>
              </div>

              <ul className="mt-3 divide-y divide-ink-100 rounded-xl border border-ink-100">
                {order.items.map((item) => (
                  <li key={item.slug} className="flex items-center gap-3 p-3">
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-ink-100">
                      <Image src={item.image || "/images/products/cpu.png"} alt="" fill sizes="48px" className="object-contain p-1" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-semibold text-ink-800">{item.name}</span>
                      <span className="block text-[10px] text-ink-400">Qty {item.qty}</span>
                    </span>
                    <span className="text-[11.5px] font-bold text-ink-900">{formatBDT(item.price * item.qty)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 ml-auto max-w-xs space-y-1.5 text-[11.5px]">
                <div className="flex justify-between text-ink-500">
                  <span>Subtotal</span>
                  <span>{formatBDT(order.subtotal)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>
                    <span>−{formatBDT(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink-500">
                  <span>Delivery</span>
                  <span>{order.delivery.charge === 0 ? "Free" : formatBDT(order.delivery.charge)}</span>
                </div>
                <div className="flex justify-between border-t border-ink-100 pt-1.5 text-[13px] font-bold text-ink-900">
                  <span>Total</span>
                  <span>{formatBDT(order.total)}</span>
                </div>
              </div>

              {order.payment.status === "verifying" && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[11px] leading-relaxed text-amber-800">
                  <p className="font-bold">Payment verification pending</p>
                  <p className="mt-0.5">
                    We received TrxID <span className="font-mono font-bold">{order.payment.trxId}</span>. Our team will
                    verify the payment and confirm your order by phone.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 text-center text-[12px] text-ink-500">
              We could not load the order details automatically. Use your order number{" "}
              <span className="font-mono font-bold text-ink-800">{orderId || "—"}</span> and mobile number on the{" "}
              <Link href="/track-order" className="font-semibold text-brand-600 hover:underline">tracking page</Link>.
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href={orderId ? `/track-order?order=${encodeURIComponent(orderId)}` : "/track-order"} className="btn btn-primary">
            Track my order
          </Link>
          <Link href="/products" className="btn btn-ghost">
            Continue shopping
          </Link>
        </div>

        <p className="mt-4 text-center text-[10.5px] leading-relaxed text-ink-400">
          Need help? Call <a href={brand.supportPhoneHref} className="font-semibold text-brand-600">{brand.supportPhone}</a> or email{" "}
          {brand.supportEmail} — {brand.hours.compact}.
        </p>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="container-page py-10"><div className="mx-auto h-80 max-w-2xl animate-pulse rounded-2xl bg-ink-100" /></div>}>
      <SuccessContent />
    </Suspense>
  );
}
