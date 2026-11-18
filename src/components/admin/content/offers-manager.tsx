"use client";

import { useMemo, useState } from "react";
import { BadgePercent, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useContent } from "@/components/content-provider";
import { contentId, type Offer } from "@/lib/content";
import { AdminCard, AdminInput } from "../ui";
import { cn } from "@/lib/utils";
import { formatBDT } from "@/lib/data";

const KIND_LABELS: Record<Offer["kind"], string> = {
  percent: "Percentage off",
  flat: "Flat amount off",
  shipping: "Free shipping",
  gift: "Gift / bundle",
};

function emptyOffer(): Offer {
  return {
    id: contentId("offer"),
    title: "",
    code: "",
    description: "",
    kind: "percent",
    value: 0,
    minSpend: 0,
    expires: "",
    href: "/products",
    active: true,
  };
}

export function OffersManager() {
  const { mounted, offers, saveOffer, deleteOffer } = useContent();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Offer | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return offers;
    return offers.filter((offer) => offer.title.toLowerCase().includes(q) || offer.code.toLowerCase().includes(q));
  }, [offers, query]);

  const patch = (partial: Partial<Offer>) => setDraft((previous) => (previous ? { ...previous, ...partial } : previous));

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim() || !draft.code.trim()) {
      window.alert("Offer title and coupon code are required.");
      return;
    }
    saveOffer({ ...draft, code: draft.code.trim().toUpperCase() });
    setDraft(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Offers manager</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Coupons, free-shipping codes and bundle offers. Active offers appear on the public offers page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative block w-48">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search offers…" className="field h-9 w-full py-0 pl-9 text-[12.5px]" />
          </label>
          <button type="button" onClick={() => setDraft(emptyOffer())} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white">
            <Plus size={13} /> New offer
          </button>
        </div>
      </div>

      {draft && (
        <AdminCard
          title={draft.title ? `Editing: ${draft.title}` : "New offer"}
          description="Code, discount value, minimum spend, expiry and link."
          action={
            <div className="flex items-center gap-2">
              <button type="button" onClick={save} className="rounded-lg bg-brand-700 px-3 py-1.5 text-[11.5px] font-bold text-white">
                Save offer
              </button>
              <button type="button" onClick={() => setDraft(null)} aria-label="Close editor" className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100">
                <X size={14} />
              </button>
            </div>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminInput label="Offer title *" value={draft.title} onChange={(title) => patch({ title })} />
            <AdminInput label="Coupon code *" value={draft.code} onChange={(code) => patch({ code })} placeholder="DIGITAL10" />
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Offer type</span>
              <select value={draft.kind} onChange={(event) => patch({ kind: event.target.value as Offer["kind"] })} className="field h-9 w-full py-0 text-[12.5px]">
                {(Object.keys(KIND_LABELS) as Offer["kind"][]).map((kind) => (
                  <option key={kind} value={kind}>
                    {KIND_LABELS[kind]}
                  </option>
                ))}
              </select>
            </label>
            <AdminInput
              label={draft.kind === "percent" ? "Discount (%)" : draft.kind === "flat" ? "Discount (৳)" : "Value (optional)"}
              value={String(draft.value)}
              onChange={(value) => patch({ value: Number(value.replace(/[^\d]/g, "")) || 0 })}
            />
            <AdminInput label="Minimum spend (৳)" value={String(draft.minSpend)} onChange={(value) => patch({ minSpend: Number(value.replace(/[^\d]/g, "")) || 0 })} />
            <AdminInput label="Expires" value={draft.expires} onChange={(expires) => patch({ expires })} placeholder="YYYY-MM-DD" />
            <AdminInput label="Link" value={draft.href} onChange={(href) => patch({ href })} />
            <AdminInput label="Description" value={draft.description} onChange={(description) => patch({ description })} />
            <div className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5 sm:col-span-2">
              <span className="text-[12px] font-semibold text-ink-700">Active on the offers page</span>
              <button type="button" role="switch" aria-checked={draft.active} onClick={() => patch({ active: !draft.active })} className={cn("relative h-6 w-11 rounded-full transition", draft.active ? "bg-emerald-500" : "bg-ink-200")}>
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", draft.active ? "left-[22px]" : "left-0.5")} />
              </button>
            </div>
          </div>
        </AdminCard>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {!mounted ? (
          [0, 1, 2].map((index) => <div key={index} className="h-32 animate-pulse rounded-2xl bg-ink-100" />)
        ) : (
          filtered.map((offer) => (
            <div key={offer.id} className={cn("rounded-2xl border p-4", offer.active ? "border-ink-100 bg-white" : "border-dashed border-ink-200 bg-ink-50/50")}>
              <div className="flex items-start gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <BadgePercent size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-bold text-ink-900">{offer.title}</p>
                  <p className="mt-0.5 text-[10.5px] text-ink-500">{KIND_LABELS[offer.kind]}{offer.value ? ` · ${offer.kind === "percent" ? `${offer.value}%` : formatBDT(offer.value)}` : ""}</p>
                </div>
                <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase", offer.active ? "bg-emerald-50 text-emerald-600" : "bg-ink-100 text-ink-400")}>
                  {offer.active ? "Active" : "Off"}
                </span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-ink-500">{offer.description || "No description."}</p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="rounded-md border border-dashed border-ink-300 bg-ink-50 px-2 py-1 font-mono text-[11px] font-bold tracking-wider text-ink-800">
                  {offer.code}
                </span>
                <div className="flex items-center">
                  <button type="button" aria-label={`Edit ${offer.title}`} onClick={() => setDraft(offer)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${offer.title}`}
                    onClick={() => {
                      if (window.confirm(`Delete offer “${offer.title}”?`)) deleteOffer(offer.id);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {(offer.minSpend > 0 || offer.expires) && (
                <p className="mt-2 text-[10px] text-ink-400">
                  {offer.minSpend > 0 && `Min spend ${formatBDT(offer.minSpend)}`}
                  {offer.minSpend > 0 && offer.expires && " · "}
                  {offer.expires && `Expires ${offer.expires}`}
                </p>
              )}
            </div>
          ))
        )}
        {mounted && filtered.length === 0 && (
          <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500 sm:col-span-2 xl:col-span-3">
            {query.trim() ? `No offers match “${query}”.` : "No offers yet — create your first coupon."}
          </p>
        )}
      </div>
    </div>
  );
}
