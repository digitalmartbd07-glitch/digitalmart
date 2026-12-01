"use client";

import { useMemo, useState } from "react";
import { BadgePercent, Copy, Film, Loader2, Pencil, Plus, Search, Upload, X } from "lucide-react";
import { useContent } from "@/components/content-provider";
import {
  BANNER_WIDTHS,
  contentId,
  offerStatus,
  type BannerWidth,
  type Offer,
  type OfferStatus,
} from "@/lib/content";
import { uploadMediaFile } from "@/lib/image";
import { AdminCard, AdminImageInput, AdminInput, Toggle } from "../ui";
import { RichTextEditor } from "../products/rich-text-editor";
import { cn } from "@/lib/utils";
import { formatBDT } from "@/lib/data";

const KIND_LABELS: Record<Offer["kind"], string> = {
  percent: "Percentage off",
  flat: "Flat amount off",
  shipping: "Free shipping",
  gift: "Gift / bundle",
};

const STATUS_META: Record<OfferStatus, { label: string; chip: string }> = {
  running: { label: "Running", chip: "bg-emerald-50 text-emerald-600" },
  scheduled: { label: "Scheduled", chip: "bg-blue-50 text-blue-600" },
  expired: { label: "Expired", chip: "bg-amber-50 text-amber-600" },
  inactive: { label: "Inactive", chip: "bg-ink-100 text-ink-400" },
};

type Tab = "all" | OfferStatus;
const TABS: Tab[] = ["all", "running", "scheduled", "expired", "inactive"];

function emptyOffer(): Offer {
  return {
    id: contentId("offer"),
    title: "",
    code: "",
    description: "",
    descriptionHtml: "",
    kind: "percent",
    value: 0,
    minSpend: 0,
    startsAt: "",
    expires: "",
    href: "/products",
    bannerImage: "",
    bannerVideo: "",
    width: "1/3",
    active: true,
  };
}

function VideoInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
        Banner video
      </span>
      <div className="flex items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <Film size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="Upload an MP4/WebM or paste a URL"
            className="field h-9 w-full min-w-0 py-0 pl-8 text-[12px]"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
          {busy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} Upload
          <input
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setBusy(true);
              void uploadMediaFile(file)
                .then(onChange)
                .finally(() => {
                  setBusy(false);
                  event.target.value = "";
                });
            }}
          />
        </label>
      </div>
    </div>
  );
}

export function OffersManager() {
  const { mounted, offers, saveOffer, deleteOffer } = useContent();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [draft, setDraft] = useState<Offer | null>(null);

  const counts = useMemo(() => {
    const tally: Record<Tab, number> = { all: offers.length, running: 0, scheduled: 0, expired: 0, inactive: 0 };
    for (const offer of offers) tally[offerStatus(offer)] += 1;
    return tally;
  }, [offers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return offers.filter((offer) => {
      if (tab !== "all" && offerStatus(offer) !== tab) return false;
      if (!q) return true;
      return offer.title.toLowerCase().includes(q) || offer.code.toLowerCase().includes(q);
    });
  }, [offers, query, tab]);

  const patch = (partial: Partial<Offer>) => setDraft((previous) => (previous ? { ...previous, ...partial } : previous));

  const openDuplicate = (offer: Offer) =>
    setDraft({
      ...offer,
      id: contentId("offer"),
      title: offer.title ? `${offer.title} (copy)` : "",
      active: false,
    });

  const save = () => {
    if (!draft) return;
    saveOffer({
      ...draft,
      code: draft.code.trim().toUpperCase(),
      title: draft.title.trim(),
      href: draft.href.trim() || "/products",
    });
    setDraft(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Offers manager</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Coupons, free-shipping codes and bundle offers with optional banner media. Running offers appear on the
            public offers page — nothing goes live until you press Save.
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

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((entry) => (
          <button
            key={entry}
            type="button"
            onClick={() => setTab(entry)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-[11px] font-bold capitalize transition",
              tab === entry
                ? "border-brand-600 bg-brand-50 text-brand-700"
                : "border-ink-200 bg-white text-ink-500 hover:border-brand-300"
            )}
          >
            {entry === "all" ? "All offers" : STATUS_META[entry].label} <span className="ml-1 text-[10px] font-semibold opacity-70">{counts[entry]}</span>
          </button>
        ))}
      </div>

      {draft && (
        <AdminCard
          title={draft.title ? `Editing: ${draft.title}` : "New offer"}
          description="Every field is optional. Uploaded images and videos keep their own proportions, so any size works."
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
            <AdminInput label="Offer title" value={draft.title} onChange={(title) => patch({ title })} placeholder="Eid mega sale" />
            <AdminInput
              label="Coupon code"
              value={draft.code}
              onChange={(code) => patch({ code: code.toUpperCase().replace(/[^A-Z0-9_-]/g, "") })}
              placeholder="DIGITAL10"
              hint="Optional — leave empty for a banner-only offer."
            />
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
            <AdminInput label="Minimum spend (৳)" value={String(draft.minSpend)} onChange={(value) => patch({ minSpend: Number(value.replace(/[^\d]/g, "")) || 0 })} hint="0 means no minimum." />
            <AdminInput label="Link (product or category)" value={draft.href} onChange={(href) => patch({ href })} placeholder="/products or /category/laptops" />
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Active from</span>
              <input type="date" value={draft.startsAt ?? ""} onChange={(event) => patch({ startsAt: event.target.value })} className="field h-9 w-full py-0 text-[12.5px]" />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Expires</span>
              <input type="date" value={draft.expires} onChange={(event) => patch({ expires: event.target.value })} className="field h-9 w-full py-0 text-[12.5px]" />
            </label>
            <AdminImageInput label="Banner image" value={draft.bannerImage ?? ""} onChange={(bannerImage) => patch({ bannerImage })} hint="Any size — the banner keeps its own proportions." />
            <VideoInput value={draft.bannerVideo ?? ""} onChange={(bannerVideo) => patch({ bannerVideo })} />
            <div className="sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Banner box width</span>
              <div className="flex flex-wrap gap-1.5">
                {BANNER_WIDTHS.map((width: BannerWidth) => (
                  <button
                    key={width}
                    type="button"
                    onClick={() => patch({ width })}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition",
                      (draft.width ?? "1/3") === width
                        ? "border-brand-600 bg-brand-50 text-brand-700"
                        : "border-ink-200 bg-white text-ink-500 hover:border-brand-300"
                    )}
                  >
                    {width}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <RichTextEditor
                label="Description"
                value={draft.descriptionHtml ?? ""}
                onChange={(descriptionHtml) => patch({ descriptionHtml })}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5 sm:col-span-2">
              <span className="text-[12px] font-semibold text-ink-700">Active on the offers page</span>
              <Toggle checked={draft.active} onChange={(active) => patch({ active })} label="Make this offer active" />
            </div>
          </div>
        </AdminCard>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {!mounted ? (
          [0, 1, 2].map((index) => <div key={index} className="h-32 animate-pulse rounded-2xl bg-ink-100" />)
        ) : (
          filtered.map((offer) => {
            const status = offerStatus(offer);
            return (
              <div key={offer.id} className={cn("rounded-2xl border p-4", status === "running" ? "border-ink-100 bg-white" : "border-dashed border-ink-200 bg-ink-50/50")}>
                {offer.bannerVideo ? (
                  <video src={offer.bannerVideo} muted playsInline preload="metadata" className="mb-3 h-24 w-full rounded-xl bg-ink-900 object-cover" />
                ) : offer.bannerImage ? (
                  // eslint-disable-next-line @next/next/no-img-element -- admin uploads can be any size
                  <img src={offer.bannerImage} alt="" className="mb-3 h-24 w-full rounded-xl object-cover" />
                ) : null}
                <div className="flex items-start gap-2">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <BadgePercent size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold text-ink-900">{offer.title || "Untitled offer"}</p>
                    <p className="mt-0.5 text-[10.5px] text-ink-500">
                      {KIND_LABELS[offer.kind]}
                      {offer.value ? ` · ${offer.kind === "percent" ? `${offer.value}%` : formatBDT(offer.value)}` : ""}
                      {` · ${offer.width ?? "1/3"}`}
                    </p>
                  </div>
                  <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase", STATUS_META[status].chip)}>
                    {STATUS_META[status].label}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-ink-500">
                  {offer.description || offer.descriptionHtml?.replace(/<[^>]+>/g, " ").trim() || "No description."}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  {offer.code ? (
                    <span className="rounded-md border border-dashed border-ink-300 bg-ink-50 px-2 py-1 font-mono text-[11px] font-bold tracking-wider text-ink-800">
                      {offer.code}
                    </span>
                  ) : (
                    <span className="text-[10px] text-ink-400">No coupon code</span>
                  )}
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => saveOffer({ ...offer, active: !offer.active })}
                      aria-label={offer.active ? `Deactivate ${offer.title}` : `Activate ${offer.title}`}
                      className={cn(
                        "mr-1 rounded-md border px-2 py-1 text-[9.5px] font-bold uppercase tracking-wide transition",
                        offer.active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "border-ink-200 bg-white text-ink-400 hover:border-brand-300 hover:text-brand-700"
                      )}
                    >
                      {offer.active ? "Active" : "Inactive"}
                    </button>
                    <button type="button" aria-label={`Duplicate ${offer.title}`} onClick={() => openDuplicate(offer)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
                      <Copy size={14} />
                    </button>
                    <button type="button" aria-label={`Edit ${offer.title}`} onClick={() => setDraft({ ...offer })} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${offer.title}`}
                      onClick={() => {
                        if (window.confirm(`Delete offer “${offer.title || "Untitled"}”?`)) deleteOffer(offer.id);
                      }}
                      className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
                {(offer.startsAt || offer.expires || offer.minSpend > 0) && (
                  <p className="mt-2 text-[10px] text-ink-400">
                    {offer.startsAt && `From ${offer.startsAt}`}
                    {offer.startsAt && (offer.expires || offer.minSpend > 0) && " · "}
                    {offer.expires && `Expires ${offer.expires}`}
                    {offer.expires && offer.minSpend > 0 && " · "}
                    {offer.minSpend > 0 && `Min ${formatBDT(offer.minSpend)}`}
                  </p>
                )}
              </div>
            );
          })
        )}
        {mounted && filtered.length === 0 && (
          <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500 sm:col-span-2 xl:col-span-3">
            {query.trim() ? `No offers match “${query}”.` : tab !== "all" ? `No ${STATUS_META[tab as OfferStatus].label.toLowerCase()} offers.` : "No offers yet — create your first coupon."}
          </p>
        )}
      </div>
    </div>
  );
}
