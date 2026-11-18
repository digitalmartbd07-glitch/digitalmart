"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, FileText, MapPin, Phone, RotateCcw, Truck } from "lucide-react";
import { formatBDT } from "@/lib/data";
import { openInvoice } from "@/lib/invoice";
import { useStore } from "@/components/store-provider";
import { cn } from "@/lib/utils";
import type { PlacedOrder } from "@/lib/types";

const statusStyles: Record<string, string> = {
  "Pending confirmation": "bg-amber-50 text-amber-700 ring-amber-200",
  "Awaiting payment verification": "bg-amber-50 text-amber-700 ring-amber-200",
  Confirmed: "bg-brand-50 text-brand-700 ring-brand-200",
  Processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  Shipped: "bg-sky-50 text-sky-700 ring-sky-200",
  Delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Cancelled: "bg-red-50 text-red-700 ring-red-200",
};

const steps = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];

export function OrderCard({ order }: { order: PlacedOrder }) {
  const { addToCart, notify, openCart } = useStore();
  const [expanded, setExpanded] = useState(false);
  const [tracking, setTracking] = useState(false);

  const stepIndex = Math.max(0, steps.indexOf(order.status === "Pending confirmation" ? "Pending" : order.status));
  const unitCount = order.items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <article className="overflow-hidden rounded-2xl border border-ink-100 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 bg-ink-50/50 px-4 py-3">
        <div>
          <p className="text-[12px] font-bold text-ink-900">Order #{order.id}</p>
          <p className="text-[10px] text-ink-400">
            {new Date(order.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} ·{" "}
            {unitCount} {unitCount === 1 ? "item" : "items"} · {order.payment}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[10px] font-bold ring-1",
            statusStyles[order.status] ?? "bg-ink-50 text-ink-600 ring-ink-200"
          )}
        >
          {order.status}
        </span>
      </header>

      <div className="px-4 py-3">
        <ul className="flex flex-wrap gap-2">
          {order.items.map((item) => (
            <li key={item.slug} className="flex items-center gap-2 rounded-lg border border-ink-100 p-1.5 pr-3">
              <span className="relative h-10 w-10 overflow-hidden rounded">
                <Image src={item.image} alt="" fill sizes="40px" className="object-contain p-0.5" />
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
                    {step}
                  </span>
                </span>
                {index < steps.length - 1 && (
                  <span className={cn("mx-1 mb-3 h-0.5 flex-1", index < stepIndex ? "bg-brand-500" : "bg-ink-200")} />
                )}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-[10px] text-ink-400">
            Courier tracking updates will appear here once your parcel is handed to the delivery partner.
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
                  <span>Discount</span>
                  <span>−{formatBDT(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-500">
                <span>Delivery</span>
                <span>{order.deliveryCharge === 0 ? "Free" : formatBDT(order.deliveryCharge)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-ink-100 pt-1 font-bold text-ink-900">
                <span>Total</span>
                <span>{formatBDT(order.total)}</span>
              </div>
              <p className="mt-1 text-[9.5px] text-ink-400">Method: {order.payment}</p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
