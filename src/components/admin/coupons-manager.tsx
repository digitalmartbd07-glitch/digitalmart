"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgePercent, Copy, Loader2, Pencil, Plus, Search, Trash2, Truck, X } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { formatBDT } from "@/lib/data";
import type { ReportsPayload } from "@/lib/reports";
import { AdminCard, AdminInput, Toggle } from "./ui";
import { DEFAULT_RANGE_30, DateRangeControls, rangeQuery, type DateRangeValue } from "./date-range";
import { cn } from "@/lib/utils";

type CouponType = "percent" | "flat" | "shipping";

type Coupon = {
  code: string;
  type: CouponType;
  value: number;
  minSpend: number;
  label: string;
  active: boolean;
  expiresAt: string | null;
  usedCount: number;
};

type Draft = {
  mode: "create" | "edit";
  code: string;
  type: CouponType;
  value: number;
  minSpend: number;
  label: string;
  active: boolean;
  expiresAt: string;
};

const TYPE_LABELS: Record<CouponType, string> = {
  percent: "Percentage off",
  flat: "Flat amount off",
  shipping: "Free shipping",
};

const emptyDraft = (): Draft => ({
  mode: "create",
  code: "",
  type: "percent",
  value: 10,
  minSpend: 0,
  label: "",
  active: true,
  expiresAt: "",
});

function valueLabel(coupon: Pick<Coupon, "type" | "value">) {
  if (coupon.type === "percent") return `${coupon.value}% off`;
  if (coupon.type === "flat") return `${formatBDT(coupon.value)} off`;
  return "Free shipping";
}

export function CouponsManager() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [range, setRange] = useState<DateRangeValue>(DEFAULT_RANGE_30);
  const [usage, setUsage] = useState<ReportsPayload["coupons"] | null>(null);
  const [usageLoading, setUsageLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reload usage when the period changes
    setUsageLoading(true);
    apiFetch<ReportsPayload>(`/api/admin/reports?${rangeQuery(range)}`)
      .then((body) => {
        if (!cancelled) setUsage(body.coupons);
      })
      .catch(() => {
        if (!cancelled) setUsage([]);
      })
      .finally(() => {
        if (!cancelled) setUsageLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  const load = async () => {
    try {
      const body = await apiFetch<{ coupons: Coupon[] }>("/api/admin/coupons");
      setCoupons(body.coupons);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load coupons.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load the coupon list from the admin API on mount
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return coupons;
    return coupons.filter(
      (coupon) => coupon.code.toLowerCase().includes(q) || coupon.label.toLowerCase().includes(q)
    );
  }, [coupons, query]);

  const patch = (partial: Partial<Draft>) =>
    setDraft((previous) => (previous ? { ...previous, ...partial } : previous));

  const openEdit = (coupon: Coupon) =>
    setDraft({
      mode: "edit",
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minSpend: coupon.minSpend,
      label: coupon.label,
      active: coupon.active,
      expiresAt: coupon.expiresAt ? coupon.expiresAt.slice(0, 10) : "",
    });

  const openDuplicate = (coupon: Coupon) =>
    setDraft({
      mode: "create",
      code: `${coupon.code.slice(0, 24)}-${Date.now().toString(36).slice(-3).toUpperCase()}`,
      type: coupon.type,
      value: coupon.value,
      minSpend: coupon.minSpend,
      label: `${coupon.label} (copy)`,
      active: false,
      expiresAt: coupon.expiresAt ? coupon.expiresAt.slice(0, 10) : "",
    });

  const save = async () => {
    if (!draft || saving) return;
    const code = draft.code.trim().toUpperCase();
    if (code.length < 3) {
      setError("Coupon code must be at least 3 characters.");
      return;
    }
    if (draft.type === "percent" && (draft.value < 1 || draft.value > 100)) {
      setError("Percentage coupons must be between 1 and 100.");
      return;
    }
    if (draft.type === "flat" && draft.value < 1) {
      setError("Flat coupons need a discount amount.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (draft.mode === "create") {
        await apiFetch("/api/admin/coupons", {
          method: "POST",
          body: JSON.stringify({
            code,
            type: draft.type,
            value: draft.value,
            minSpend: draft.minSpend,
            label: draft.label.trim(),
            active: draft.active,
            expiresAt: draft.expiresAt || null,
          }),
        });
        setNotice(`Coupon ${code} created.`);
      } else {
        await apiFetch("/api/admin/coupons", {
          method: "PATCH",
          body: JSON.stringify({
            code,
            type: draft.type,
            value: draft.value,
            minSpend: draft.minSpend,
            label: draft.label.trim(),
            active: draft.active,
            expiresAt: draft.expiresAt || null,
          }),
        });
        setNotice(`Coupon ${code} updated.`);
      }
      setDraft(null);
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this coupon.");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (coupon: Coupon) => {
    setCoupons((previous) =>
      previous.map((entry) => (entry.code === coupon.code ? { ...entry, active: !entry.active } : entry))
    );
    try {
      await apiFetch("/api/admin/coupons", {
        method: "PATCH",
        body: JSON.stringify({ code: coupon.code, active: !coupon.active }),
      });
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "Could not update this coupon.");
      await load();
    }
  };

  const remove = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon “${coupon.code}”? Customers will no longer be able to use it.`)) return;
    try {
      await apiFetch(`/api/admin/coupons?code=${encodeURIComponent(coupon.code)}`, { method: "DELETE" });
      setNotice(`Coupon ${coupon.code} deleted.`);
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this coupon.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Business</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Coupons</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Create discount codes for checkout — percentage, flat amount or free shipping. Toggle a code off to pause it
            without deleting its history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative block w-44">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search codes…"
              className="field h-9 w-full py-0 pl-9 text-[12.5px]"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setDraft(emptyDraft());
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white"
          >
            <Plus size={13} /> New coupon
          </button>
        </div>
      </div>

      <DateRangeControls value={range} onChange={setRange} showGranularity={false} />

      <AdminCard title="Coupon usage in this period" description="Codes redeemed on orders placed in the selected dates.">
        {usageLoading && !usage ? (
          <div className="h-16 animate-pulse rounded-xl bg-ink-100" />
        ) : !usage || usage.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink-200 px-4 py-5 text-center text-[12px] text-ink-500">
            No coupon was redeemed in this period.
          </p>
        ) : (
          <div className="space-y-1.5">
            {usage.map((entry) => (
              <div key={entry.code} className="flex flex-wrap items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] odd:bg-ink-50/60">
                <span className="rounded-md border border-dashed border-ink-300 bg-white px-2 py-0.5 font-mono text-[10.5px] font-bold tracking-wider text-ink-800">
                  {entry.code}
                </span>
                <span className="text-ink-500">{entry.uses} uses</span>
                <span className="ml-auto text-ink-500">Discount {formatBDT(entry.discount)}</span>
                <span className="w-28 text-right font-bold text-ink-900">Revenue {formatBDT(entry.revenue)}</span>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2.5 text-[12px] font-semibold text-emerald-700">
          {notice}
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="text-emerald-500 hover:text-emerald-700">
            <X size={14} />
          </button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-[12px] font-semibold text-red-700">
          {error}
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss" className="text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </div>
      )}

      {draft && (
        <AdminCard
          title={draft.mode === "create" ? "New coupon" : `Editing ${draft.code}`}
          description="Codes are stored in the cloud database and checked at checkout."
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-[11.5px] font-bold text-white disabled:opacity-50"
              >
                {saving && <Loader2 size={12} className="animate-spin" />}
                {draft.mode === "create" ? "Create coupon" : "Save changes"}
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Close editor"
                className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100"
              >
                <X size={14} />
              </button>
            </div>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminInput
              label="Coupon code *"
              value={draft.code}
              onChange={(value) => patch({ code: value.toUpperCase().replace(/[^A-Z0-9_-]/g, "") })}
              placeholder="DIGITAL10"
              hint="Letters, numbers, dash and underscore."
            />
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Type</span>
              <select
                value={draft.type}
                onChange={(event) => patch({ type: event.target.value as CouponType })}
                className="field h-9 w-full py-0 text-[12.5px]"
              >
                {(Object.keys(TYPE_LABELS) as CouponType[]).map((type) => (
                  <option key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </label>
            <AdminInput
              label={draft.type === "percent" ? "Discount (%)" : draft.type === "flat" ? "Discount (৳)" : "Value (not used)"}
              value={String(draft.value)}
              onChange={(value) => patch({ value: Number(value.replace(/[^\d]/g, "")) || 0 })}
            />
            <AdminInput
              label="Minimum spend (৳)"
              value={String(draft.minSpend)}
              onChange={(value) => patch({ minSpend: Number(value.replace(/[^\d]/g, "")) || 0 })}
              hint="0 means no minimum."
            />
            <AdminInput
              label="Label"
              value={draft.label}
              onChange={(label) => patch({ label })}
              placeholder="Eid sale 10% off"
              hint="Shown with the discount in the cart."
            />
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Expires (optional)
              </span>
              <input
                type="date"
                value={draft.expiresAt}
                onChange={(event) => patch({ expiresAt: event.target.value })}
                className="field h-9 w-full py-0 text-[12.5px]"
              />
            </label>
            <div className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5 sm:col-span-2">
              <span className="text-[12px] font-semibold text-ink-700">Active at checkout</span>
              <Toggle
                checked={draft.active}
                onChange={(active) => patch({ active })}
                label="Make this coupon active"
              />
            </div>
          </div>
        </AdminCard>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-36 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((coupon) => (
            <div
              key={coupon.code}
              className={cn(
                "rounded-2xl border p-4",
                coupon.active ? "border-ink-100 bg-white" : "border-dashed border-ink-200 bg-ink-50/50"
              )}
            >
              <div className="flex items-start gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  {coupon.type === "shipping" ? <Truck size={17} /> : <BadgePercent size={17} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[13px] font-extrabold tracking-wider text-ink-900">{coupon.code}</p>
                  <p className="mt-0.5 text-[10.5px] text-ink-500">
                    {valueLabel(coupon)}
                    {coupon.minSpend > 0 ? ` · min ${formatBDT(coupon.minSpend)}` : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase",
                    coupon.active ? "bg-emerald-50 text-emerald-600" : "bg-ink-100 text-ink-400"
                  )}
                >
                  {coupon.active ? "Active" : "Paused"}
                </span>
              </div>

              <p className="mt-2 truncate text-[11px] text-ink-500">{coupon.label || "No label."}</p>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-2.5">
                <span className="text-[10px] text-ink-400">
                  {coupon.usedCount} used
                  {coupon.expiresAt ? ` · expires ${coupon.expiresAt.slice(0, 10)}` : ""}
                </span>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => void toggle(coupon)}
                    className="rounded-md px-2 py-1 text-[10px] font-bold text-ink-500 transition hover:bg-ink-100 hover:text-ink-800"
                  >
                    {coupon.active ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${coupon.code}`}
                    onClick={() => openEdit(coupon)}
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Duplicate ${coupon.code}`}
                    onClick={() => openDuplicate(coupon)}
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100"
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${coupon.code}`}
                    onClick={() => void remove(coupon)}
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500 sm:col-span-2 xl:col-span-3">
              {query.trim() ? `No coupons match “${query}”.` : "No coupons yet — create your first discount code."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
