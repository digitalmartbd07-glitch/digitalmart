"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Package, Search } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { OrderCard } from "@/components/account/order-card";
import { useServerOrders } from "@/components/account/use-server-orders";
import { useAuth } from "@/components/auth-provider";
import { cn } from "@/lib/utils";

const filters = ["All", "Active", "Delivered"] as const;

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const { orders, loading, error } = useServerOrders(Boolean(user));
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        filter === "All" ||
        (filter === "Delivered" ? order.status === "delivered" : order.status !== "delivered");
      const term = query.trim().toLowerCase();
      const matchesQuery =
        !term || order.orderNumber.toLowerCase().includes(term) || order.customer.phone.includes(term);
      return matchesStatus && matchesQuery;
    });
  }, [orders, filter, query]);

  const busy = authLoading || (Boolean(user) && loading);

  return (
    <>
      <Breadcrumbs items={[{ label: "My account", href: "/account" }, { label: "My orders" }]} />
      <div className="mt-3">
        <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">My orders</h1>
        <p className="mt-1 text-[12px] text-ink-500">Track deliveries and download invoices for every order.</p>
      </div>

      {authLoading ? null : !user ? (
        <div className="mt-4 rounded-2xl border border-ink-100 bg-white p-6 text-center">
          <Package size={26} className="mx-auto text-ink-300" />
          <p className="mt-2 font-display text-[16px] font-bold text-ink-900">Sign in to see your order history</p>
          <p className="mx-auto mt-1 max-w-md text-[11.5px] leading-relaxed text-ink-500">
            Orders you place while signed in appear here automatically. Placed a guest order? Track it with your order
            number and mobile number.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link href="/login" className="btn btn-primary">Sign in</Link>
            <Link href="/register" className="btn btn-ghost">Create account</Link>
            <Link href="/track-order" className="btn btn-ghost">Track a guest order</Link>
          </div>
        </div>
      ) : (
        <>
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
                  {item === "All" && !busy ? ` (${orders.length})` : ""}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by order number or phone"
                className="field h-9 pl-9 text-[11px]"
              />
            </div>
          </div>

          {error ? (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">{error}</p>
          ) : busy ? (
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
            Need to change an order? Call our hotline or message us on WhatsApp with your order number as soon as possible.
          </p>
        </>
      )}
    </>
  );
}
