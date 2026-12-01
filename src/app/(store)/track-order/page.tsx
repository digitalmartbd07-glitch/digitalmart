"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { OrderCard } from "@/components/account/order-card";
import { apiFetch } from "@/lib/api-client";
import type { ClientOrder } from "@/lib/order-types";

function TrackContent() {
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get("order") ?? "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<ClientOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) {
      setError("Enter your order number and the mobile number used for the order.");
      return;
    }
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const body = await apiFetch<{ order: ClientOrder }>(
        `/api/orders/track?order=${encodeURIComponent(orderNumber.trim())}&phone=${encodeURIComponent(phone.trim())}`
      );
      setOrder(body.order);
    } catch (trackError) {
      setError(trackError instanceof Error ? trackError.message : "Could not find this order.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Breadcrumbs items={[{ label: "Track order" }]} />
      <div className="mt-3">
        <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">Track your order</h1>
        <p className="mt-1 text-[12px] text-ink-500">Enter your order number and the mobile number used at checkout.</p>
      </div>

      <form onSubmit={submit} className="mt-4 grid gap-3 rounded-2xl border border-ink-100 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="order" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
            Order number
          </label>
          <input
            id="order"
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            placeholder="DM-261125-A1B2"
            className="field"
          />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
            Mobile number
          </label>
          <input
            id="phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            inputMode="numeric"
            placeholder="01XXXXXXXXX"
            className="field"
          />
        </div>
        <button type="submit" disabled={loading} className="btn btn-primary h-10 disabled:opacity-70">
          <PackageSearch size={15} /> {loading ? "Searching…" : "Track"}
        </button>
      </form>

      {error && (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">{error}</p>
      )}

      {order && (
        <div className="mt-4">
          <OrderCard order={order} />
        </div>
      )}
    </>
  );
}

export default function TrackOrderPage() {
  return (
    <div className="container-page py-4 lg:py-6">
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-ink-100" />}>
        <TrackContent />
      </Suspense>
    </div>
  );
}
