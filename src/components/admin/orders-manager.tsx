"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, FileText, Loader2, Package, PackageSearch, RefreshCw, Search, Trash2, Truck } from "lucide-react";
import { AdminCard } from "./ui";
import { apiFetch } from "@/lib/api-client";
import { formatBDT } from "@/lib/data";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type ClientOrder,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/order-types";
import { cn } from "@/lib/utils";

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  verifying: "Verifying",
  paid: "Paid",
  refunded: "Refunded",
};

const STATUS_TONE: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-sky-50 text-sky-700 ring-sky-200",
  processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  packed: "bg-violet-50 text-violet-700 ring-violet-200",
  shipped: "bg-brand-50 text-brand-700 ring-brand-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
  returned: "bg-ink-100 text-ink-600 ring-ink-200",
};

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export function OrdersManager() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(() => searchParams.get("status") ?? "");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, { status: OrderStatus; paymentStatus: PaymentStatus; adminNote: string }>
  >({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (status) params.set("status", status);
      if (search.trim()) params.set("q", search.trim());
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const body = await apiFetch<{ orders: ClientOrder[]; total: number; pages: number }>(
        `/api/admin/orders?${params.toString()}`
      );
      setOrders(body.orders);
      setTotal(body.total);
      setPages(body.pages);
      setDrafts(
        Object.fromEntries(
          body.orders.map((order) => [
            order.orderNumber,
            { status: order.status, paymentStatus: order.payment.status, adminNote: order.adminNote ?? "" },
          ])
        )
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [from, page, search, status, to]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- refetch whenever the filters change
    void load();
  }, [load]);

  const save = async (order: ClientOrder) => {
    const draft = drafts[order.orderNumber];
    if (!draft) return;
    setSaving(order.orderNumber);
    setError("");
    try {
      const body = await apiFetch<{ order: ClientOrder }>(
        `/api/admin/orders/${encodeURIComponent(order.orderNumber)}`,
        { method: "PATCH", body: JSON.stringify(draft) }
      );
      setOrders((entries) =>
        entries.map((entry) => (entry.orderNumber === order.orderNumber ? body.order : entry))
      );
      setDrafts((entries) => ({
        ...entries,
        [order.orderNumber]: {
          status: body.order.status,
          paymentStatus: body.order.payment.status,
          adminNote: body.order.adminNote ?? "",
        },
      }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the order.");
    } finally {
      setSaving(null);
    }
  };

  const remove = async (order: ClientOrder) => {
    if (
      !window.confirm(
        `Delete order ${order.orderNumber} permanently? This cannot be undone — the customer's order history will lose it.`
      )
    ) {
      return;
    }
    setDeleting(order.orderNumber);
    setError("");
    try {
      await apiFetch(`/api/admin/orders/${encodeURIComponent(order.orderNumber)}`, { method: "DELETE" });
      setOrders((entries) => entries.filter((entry) => entry.orderNumber !== order.orderNumber));
      setTotal((value) => Math.max(0, value - 1));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the order.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Sales</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Orders</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Every order placed on the storefront lands here. Update status to move it through packing, delivery or returns —
            customers see the same timeline on their account and tracking page.
          </p>
        </div>
        <span className="rounded-lg bg-ink-100 px-3 py-2 text-[11px] font-bold text-ink-600">{total} orders</span>
      </div>

      <AdminCard
        title="All orders"
        description="Search by order number, customer name or phone. Click a row to see items, address and notes."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setPage(1);
                setSearch(query);
              }}
              className="relative"
            >
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Order number, name, phone"
                className="field h-9 w-56 py-0 pl-8 text-[12px]"
              />
            </form>
            <select
              value={status}
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
              className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-[11.5px] font-semibold text-ink-700"
            >
              <option value="">All statuses</option>
              {ORDER_STATUSES.map((entry) => (
                <option key={entry} value={entry}>
                  {ORDER_STATUS_LABELS[entry]}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => {
                  setPage(1);
                  setFrom(event.target.value);
                }}
                className="field h-9 w-[130px] py-0 text-[11.5px]"
                aria-label="Orders from date"
              />
              <span className="text-[11px] text-ink-400">to</span>
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => {
                  setPage(1);
                  setTo(event.target.value);
                }}
                className="field h-9 w-[130px] py-0 text-[11.5px]"
                aria-label="Orders to date"
              />
              {(from || to) && (
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setFrom("");
                    setTo("");
                  }}
                  className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-[11px] font-semibold text-ink-500 hover:text-red-600"
                >
                  Clear
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => void load()}
              aria-label="Refresh orders"
              className="grid h-9 w-9 place-items-center rounded-lg border border-ink-200 bg-white text-ink-500 transition hover:border-brand-300 hover:text-brand-600"
            >
              <RefreshCw size={13} className={cn(loading && "animate-spin")} />
            </button>
          </div>
        }
      >
        {error && (
          <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] font-semibold text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <p className="flex items-center gap-2 py-8 text-[12px] text-ink-400">
            <Loader2 size={14} className="animate-spin" /> Loading orders…
          </p>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <PackageSearch size={26} className="text-ink-300" />
            <p className="text-[12.5px] font-semibold text-ink-600">No orders match this view yet.</p>
            <p className="text-[11px] text-ink-400">Orders placed from the storefront checkout will appear here instantly.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {orders.map((order) => {
              const draft = drafts[order.orderNumber] ?? {
                status: order.status,
                paymentStatus: order.payment.status,
                adminNote: order.adminNote ?? "",
              };
              const dirty =
                draft.status !== order.status ||
                draft.paymentStatus !== order.payment.status ||
                draft.adminNote !== (order.adminNote ?? "");
              const open = expanded === order.orderNumber;
              return (
                <div key={order.orderNumber} className="rounded-xl border border-ink-100 bg-white">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : order.orderNumber)}
                    className="flex w-full flex-wrap items-center gap-3 px-3.5 py-3 text-left"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-50 text-ink-500">
                      <Truck size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-bold text-ink-900">
                        {order.orderNumber}
                        <span className="ml-2 font-semibold text-ink-400">{order.customer.name}</span>
                      </span>
                      <span className="block text-[10.5px] text-ink-400">
                        {formatDate(order.createdAt)} · {order.items.length} item{order.items.length === 1 ? "" : "s"} ·{" "}
                        {order.payment.label} ({PAYMENT_LABELS[order.payment.status]})
                      </span>
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[10.5px] font-bold ring-1",
                        STATUS_TONE[order.status]
                      )}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                    <span className="text-[12.5px] font-extrabold text-ink-900">{formatBDT(order.total)}</span>
                    <ChevronDown size={15} className={cn("text-ink-400 transition", open && "rotate-180")} />
                  </button>

                  {open && (
                    <div className="border-t border-ink-100 px-3.5 py-3.5">
                      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
                        <div className="space-y-3">
                          <div className="rounded-lg bg-ink-50/60 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Deliver to</p>
                            <p className="mt-1 text-[12px] font-semibold text-ink-800">{order.customer.name}</p>
                            <p className="text-[11.5px] text-ink-500">
                              {order.customer.address}, {order.customer.area}, {order.customer.city}
                            </p>
                            <p className="text-[11.5px] text-ink-500">
                              {order.customer.phone}
                              {order.customer.email ? ` · ${order.customer.email}` : ""}
                            </p>
                            {order.customer.note && (
                              <p className="mt-1 text-[11px] italic text-ink-400">Note: {order.customer.note}</p>
                            )}
                          </div>

                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Documents</p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {(
                                [
                                  { slug: "invoice", label: "Invoice", icon: FileText },
                                  { slug: "challan", label: "Challan", icon: Truck },
                                  { slug: "packing-slip", label: "Packing slip", icon: Package },
                                ] as const
                              ).map(({ slug, label, icon: Icon }) => (
                                <a
                                  key={slug}
                                  href={`/documents/${encodeURIComponent(order.orderNumber)}/${slug}`}
                                  target="_blank"
                                  rel="noopener"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-600"
                                >
                                  <Icon size={12} />
                                  {label}
                                </a>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Items</p>
                            <div className="mt-1.5 space-y-1.5">
                              {order.items.map((item) => (
                                <div
                                  key={item.slug}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-ink-100 px-2.5 py-1.5"
                                >
                                  <span className="min-w-0 truncate text-[12px] text-ink-800">{item.name}</span>
                                  <span className="shrink-0 text-[11.5px] text-ink-500">
                                    {item.qty} × {formatBDT(item.price)}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-2 space-y-0.5 text-[11.5px] text-ink-500">
                              <p className="flex justify-between">
                                <span>Subtotal</span>
                                <span>{formatBDT(order.subtotal)}</span>
                              </p>
                              {order.discount > 0 && (
                                <p className="flex justify-between text-emerald-600">
                                  <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>
                                  <span>-{formatBDT(order.discount)}</span>
                                </p>
                              )}
                              <p className="flex justify-between">
                                <span>Delivery — {order.delivery.label}</span>
                                <span>{formatBDT(order.delivery.charge)}</span>
                              </p>
                              <p className="flex justify-between border-t border-ink-100 pt-1 text-[12.5px] font-bold text-ink-900">
                                <span>Total</span>
                                <span>{formatBDT(order.total)}</span>
                              </p>
                            </div>
                          </div>

                          {order.statusHistory.length > 0 && (
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">History</p>
                              <ul className="mt-1 space-y-0.5 text-[11px] text-ink-500">
                                {order.statusHistory.map((entry, index) => (
                                  <li key={`${entry.status}-${index}`}>
                                    {ORDER_STATUS_LABELS[entry.status]} · {formatDate(entry.at)} · {entry.by}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2.5">
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                              Order status
                            </span>
                            <select
                              value={draft.status}
                              onChange={(event) =>
                                setDrafts((entries) => ({
                                  ...entries,
                                  [order.orderNumber]: { ...draft, status: event.target.value as OrderStatus },
                                }))
                              }
                              className="field h-9 py-0 text-[12.5px]"
                            >
                              {ORDER_STATUSES.map((entry) => (
                                <option key={entry} value={entry}>
                                  {ORDER_STATUS_LABELS[entry]}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                              Payment status
                            </span>
                            <select
                              value={draft.paymentStatus}
                              onChange={(event) =>
                                setDrafts((entries) => ({
                                  ...entries,
                                  [order.orderNumber]: {
                                    ...draft,
                                    paymentStatus: event.target.value as PaymentStatus,
                                  },
                                }))
                              }
                              className="field h-9 py-0 text-[12.5px]"
                            >
                              {(Object.keys(PAYMENT_LABELS) as PaymentStatus[]).map((entry) => (
                                <option key={entry} value={entry}>
                                  {PAYMENT_LABELS[entry]}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                              Internal note
                            </span>
                            <textarea
                              value={draft.adminNote}
                              onChange={(event) =>
                                setDrafts((entries) => ({
                                  ...entries,
                                  [order.orderNumber]: { ...draft, adminNote: event.target.value },
                                }))
                              }
                              rows={3}
                              placeholder="Courier, call summary, stock issue…"
                              className="field text-[12px]"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={!dirty || saving === order.orderNumber}
                            onClick={() => void save(order)}
                            className="btn btn-primary flex w-full items-center justify-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {saving === order.orderNumber ? <Loader2 size={13} className="animate-spin" /> : null}
                            {saving === order.orderNumber ? "Saving…" : "Save changes"}
                          </button>
                          <button
                            type="button"
                            disabled={deleting === order.orderNumber}
                            onClick={() => void remove(order)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-[11.5px] font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deleting === order.orderNumber ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Trash2 size={13} />
                            )}
                            {deleting === order.orderNumber ? "Deleting…" : "Delete order"}
                          </button>
                          {order.payment.trxId && (
                            <p className="text-[10.5px] text-ink-400">
                              Customer TrxID: <strong className="text-ink-600">{order.payment.trxId}</strong>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(value - 1, 1))}
              className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-ink-600 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-[11px] text-ink-400">
              Page {page} of {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage((value) => Math.min(value + 1, pages))}
              className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-ink-600 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
