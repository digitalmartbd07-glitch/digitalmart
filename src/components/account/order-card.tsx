"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, FileText, MapPin, Phone, RotateCcw, Truck } from "lucide-react";
import { formatBDT } from "@/lib/data";
import { openInvoice } from "@/lib/invoice";
import { useStore } from "@/components/store-provider";
import { ORDER_STATUS_LABELS, type ClientOrder } from "@/lib/order-types";
import { cn } from "@/lib/utils";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-brand-50 text-brand-700 ring-brand-200",
  processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  packed: "bg-violet-50 text-violet-700 ring-violet-200",
  shipped: "bg-sky-50 text-sky-700 ring-sky-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
  returned: "bg-rose-50 text-rose-700 ring-rose-200",
};

const steps = ["pending", "confirmed", "processing", "packed", "shipped", "delivered"] as const;

export function OrderCard({ order }: { order: ClientOrder }) {
  const { addToCart, notify, openCart } = useStore();
  const [expanded, setExpanded] = useState(false);
  const [tracking, setTracking] = useState(false);

  const stepIndex = steps.indexOf(order.status as (typeof steps)[number]);
  const unitCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const cancelled = order.status === "cancelled" || order.status === "returned";

  return (
    <article className="overflow-hidden rounded-2xl border border-ink-100 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 bg-ink-50/50 px-4 py-3">
        <div>
          <p className="text-[12px] font-bold text-ink-900">Order #{order.orderNumber}</p>
          <p className="text-[10px] text-ink-400">
            {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} ·{" "}
            {unitCount} {unitCount === 1 ? "item" : "items"} · {order.payment.label}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[10px] font-bold ring-1",
            statusStyles[order.status] ?? "bg-ink-50 text-ink-600 ring-ink-200"
          )}
        >
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </header>

      <div className="px-4 py-3">
        <ul className="flex flex-wrap gap-2">
          {order.items.map((item) => (
            <li key={item.slug} className="flex items-center gap-2 rounded-lg border border-ink-100 p-1.5 pr-3">
              <span className="relative h-10 w-10 overflow-hidden rounded">
                <Image src={item.image || "/images/products/cpu.png"} alt="" fill sizes="40px" className="object-contain p-0.5" />
              </span>
              <span>
                <Link href={`/product/${item.slug}`} className="line-clamp-1 block max-w-[180px] text-[10.5px] font-semibold text-ink-700">
                  {item.name}
                </Link>
                <span className="text-[9.5px] text-ink-400">
                  {item.qty} × {formatBDT(item.price)}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink-50 pt-2.5">
          <p className="text-[12px] font-bold text-ink-900">Total: {formatBDT(order.total)}</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setTracking((value) => !value)}
              className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2.5 py-1.5 text-[10px] font-semibold text-ink-600 hover:border-brand-300 hover:text-brand-700"
            >
              <Truck size={11} /> Track
            </button>
            <button
              onClick={() => openInvoice(order)}
              className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2.5 py-1.5 text-[10px] font-semibold text-ink-600 hover:border-brand-300 hover:text-brand-700"
            >
              <FileText size={11} /> Invoice
            </button>
            <button
              onClick={() => {
                order.items.forEach((item) => addToCart(item.slug, item.qty, false));
                notify("Items added to cart");
                openCart();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2.5 py-1.5 text-[10px] font-semibold text-ink-600 hover:border-brand-300 hover:text-brand-700"
            >
              <RotateCcw size={11} /> Reorder
            </button>
            <button
              onClick={() => setExpanded((value) => !value)}
              className="inline-flex items-center gap-1 rounded-lg bg-ink-900 px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-ink-800"
            >
              Details <ChevronDown size={11} className={cn("transition", expanded && "rotate-180")} />
            </button>
          </div>
        </div>
      </div>

      {tracking && (
        <div className="border-t border-ink-100 bg-ink-50/40 px-4 py-4">
          {cancelled ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
              This order was {ORDER_STATUS_LABELS[order.status].toLowerCase()}. Call{" "}
              <a href="tel:+8801709867815" className="underline">01709-867815</a> if you need help.
            </p>
          ) : (
            <ol className="flex items-center">
              {steps.map((step, index) => (
                <li key={step} className="flex flex-1 items-center last:flex-none">
                  <span className="flex flex-col items-center gap-1">
                    <span
                      className={cn(
                        "grid h-6 w-6 place-items-center rounded-full text-[9px] font-bold ring-2",
                        index <= stepIndex ? "bg-brand-600 text-white ring-brand-200" : "bg-white text-ink-400 ring-ink-200"
                      )}
                    >
                      {index + 1}
                    </span>
                    <span className={cn("text-[9px] font-semibold", index <= stepIndex ? "text-brand-700" : "text-ink-400")}>
                      {ORDER_STATUS_LABELS[step].split(" ")[0]}
                    </span>
                  </span>
                  {index < steps.length - 1 && (
                    <span className={cn("mx-1 mb-3 h-0.5 flex-1", index < stepIndex ? "bg-brand-500" : "bg-ink-200")} />
                  )}
                </li>
              ))}
            </ol>
          )}
          <ul className="mt-3 space-y-1 border-t border-ink-200/60 pt-2">
            {[...order.statusHistory].reverse().slice(0, 4).map((entry, index) => (
              <li key={`${entry.at}-${index}`} className="flex items-start justify-between gap-3 text-[10px]">
                <span className="font-semibold text-ink-700">
                  {ORDER_STATUS_LABELS[entry.status]}
                  {entry.note ? <span className="font-normal text-ink-400"> — {entry.note}</span> : null}
                </span>
                <span className="shrink-0 text-ink-400">
                  {new Date(entry.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] text-ink-400">
            Delivery: {order.delivery.label}
            {order.delivery.eta ? ` · ${order.delivery.eta}` : ""}
          </p>
        </div>
      )}

      {expanded && (
        <div className="border-t border-ink-100 px-4 py-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-ink-100 p-3">
              <p className="mb-1 flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-ink-400">
                <MapPin size={11} /> Delivery address
              </p>
              <p className="text-[11px] font-semibold text-ink-800">{order.customer.name}</p>
              <p className="text-[10.5px] leading-relaxed text-ink-500">
                {order.customer.address}
                {order.customer.area ? `, ${order.customer.area}` : ""}, {order.customer.city}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[10.5px] text-ink-500">
                <Phone size={10} /> {order.customer.phone}
              </p>
            </div>
            <div className="rounded-lg border border-ink-100 p-3 text-[10.5px]">
              <p className="mb-1 text-[9.5px] font-bold uppercase tracking-wider text-ink-400">Payment summary</p>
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
              <div className="mt-1 flex justify-between border-t border-ink-100 pt-1 font-bold text-ink-900">
                <span>Total</span>
                <span>{formatBDT(order.total)}</span>
              </div>
              <p className="mt-1 text-[9.5px] text-ink-400">
                Method: {order.payment.label}
                {order.payment.trxId ? ` · TrxID ${order.payment.trxId}` : ""}
              </p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
