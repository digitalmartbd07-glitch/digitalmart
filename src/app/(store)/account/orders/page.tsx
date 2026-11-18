"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Package, Search } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { OrderCard } from "@/components/account/order-card";
import { useStore } from "@/components/store-provider";
import { cn } from "@/lib/utils";

const filters = ["All", "Active", "Delivered"] as const;

export default function OrdersPage() {
  const { mounted, orders } = useStore();
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        filter === "All" ||
        (filter === "Delivered" ? order.status === "Delivered" : order.status !== "Delivered");
      const matchesQuery =
        !query.trim() ||
        order.id.toLowerCase().includes(query.trim().toLowerCase()) ||
        order.customer.phone.includes(query.trim());
      return matchesStatus && matchesQuery;
    });
  }, [orders, filter, query]);

  return (
    <>
      <Breadcrumbs items={[{ label: "My account", href: "/account" }, { label: "My orders" }]} />
      <div className="mt-3">
        <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">My orders</h1>
        <p className="mt-1 text-[12px] text-ink-500">Track deliveries and download invoices for every order on this device.</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg border border-ink-200 bg-white p-1">
          {filters.map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={cn(
                "rounded-md px-3 py-1.5 text-[10.5px] font-semibold transition",
                filter === item ? "bg-ink-900 text-white" : "text-ink-500 hover:bg-ink-50"
              )}
            >
              {item}
              {item === "All" && mounted ? ` (${orders.length})` : ""}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by order ID or phone"
            className="field h-9 pl-9 text-[11px]"
          />
        </div>
      </div>

      {!mounted ? (
        <div className="mt-4 space-y-2.5">
          {[1, 2].map((item) => (
            <div key={item} className="h-40 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-500">
            <Package size={24} />
          </span>
          <p className="mt-3 font-display text-lg font-bold text-ink-900">
            {orders.length === 0 ? "No orders yet" : "No orders match this filter"}
          </p>
          <p className="mt-1 max-w-sm text-[11.5px] text-ink-500">
            {orders.length === 0
              ? "Once you place an order, it will appear here with its status and invoice."
              : "Try a different tab or clear the search box."}
          </p>
          <Link href="/products" className="btn btn-primary mt-4">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {visible.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}

      <p className="mt-4 rounded-xl border border-ink-100 bg-white px-3.5 py-2.5 text-[10px] leading-relaxed text-ink-400">
        Orders are stored securely in this browser for the preview. Live order histories will be available once customer
        accounts are connected.
      </p>
    </>
  );
}
