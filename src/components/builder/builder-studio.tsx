"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Camera,
  ChevronRight,
  Cpu,
  Eye,
  EyeOff,
  Info,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useStore } from "@/components/store-provider";
import { useCatalog } from "@/components/catalog-provider";
import { brand } from "@/lib/brand";
import { brandName, formatBDT, getProduct } from "@/lib/data";
import type { Product } from "@/lib/types";
import {
  boardMemoryFor,
  builderWatts,
  cameraCapacity,
  cctvBuilderSlots,
  cpuSocketFor,
  isCctvOptionCompatible,
  isPcOptionCompatible,
  pcBuilderSlots,
  pruneCctvSelection,
  prunePcSelection,
  type BuilderEntry,
  type BuilderSelection,
  type BuilderSlot,
  type CctvSystem,
} from "@/lib/builder-data";
import { cn } from "@/lib/utils";

const groups = ["Core components", "Peripherals & others"] as const;

const cctvSystemSlots = ["camera", "recorder", "power", "connector", "cable"];

type PickerState = {
  slot: BuilderSlot;
  mode: "replace" | "add" | "replace-entry";
  targetSlug?: string;
};

export function BuilderStudio() {
  const { addToCart, openCart, notify } = useStore();
  const [tab, setTab] = useState<"pc" | "cctv">("pc");
  const [pcSelection, setPcSelection] = useState<BuilderSelection>({});
  const [cctvSelection, setCctvSelection] = useState<BuilderSelection>({});
  const [cctvSystem, setCctvSystem] = useState<CctvSystem>("analog");
  const [hideUnconfigured, setHideUnconfigured] = useState(false);
  const [picker, setPicker] = useState<PickerState | null>(null);
  const [notes, setNotes] = useState<{ pc: string; cctv: string }>({ pc: "", cctv: "" });

  const slots = tab === "pc" ? pcBuilderSlots : cctvBuilderSlots;
  const selection = tab === "pc" ? pcSelection : cctvSelection;
  const setSelection = tab === "pc" ? setPcSelection : setCctvSelection;
  const note = notes[tab];

  const updateSelection = (updater: (previous: BuilderSelection) => BuilderSelection) => {
    setSelection(updater);
  };

  const stats = useMemo(() => {
    let total = 0;
    let items = 0;
    let watts = 0;
    let cameras = 0;
    slots.forEach((slot) => {
      (selection[slot.id] ?? []).forEach((entry) => {
        const product = getProduct(entry.slug);
        if (!product) return;
        total += product.price * entry.qty;
        items += entry.qty;
        watts += (builderWatts[entry.slug] ?? 0) * entry.qty;
        if (slot.id === "camera") cameras += entry.qty;
      });
    });
    const missing = slots.filter((slot) => slot.required && (selection[slot.id]?.length ?? 0) === 0);
    return { total, items, watts, cameras, missing };
  }, [selection, slots]);

  const configuredRequired = slots.filter(
    (slot) => slot.required && (selection[slot.id]?.length ?? 0) > 0
  ).length;
  const requiredTotal = slots.filter((slot) => slot.required).length;
  const capacity = tab === "cctv" ? cameraCapacity(cctvSelection) : undefined;
  const socket = tab === "pc" ? cpuSocketFor(pcSelection) : undefined;
  const memory = tab === "pc" ? boardMemoryFor(pcSelection) : undefined;
  const pickerProduct = (slotId: string) => {
    const slug = selection[slotId]?.[0]?.slug;
    return slug ? getProduct(slug) : undefined;
  };

  const optionSlugs = useMemo(() => {
    const map: Record<string, string[]> = {};
    slots.forEach((slot) => {
      map[slot.id] = slot.slugs.filter((slug) =>
        tab === "pc"
          ? isPcOptionCompatible(slot.id, slug, selection)
          : isCctvOptionCompatible(slot.id, slug, cctvSystem)
      );
    });
    return map;
  }, [slots, selection, tab, cctvSystem]);

  const pickerOptions = useMemo(() => {
    if (!picker) return [];
    return (optionSlugs[picker.slot.id] ?? [])
      .map((slug) => getProduct(slug))
      .filter((product): product is Product => Boolean(product));
  }, [picker, optionSlugs]);

  const compatibilityNote = (slotId: string) => {
    if (tab === "cctv") {
      if (cctvSystemSlots.includes(slotId)) {
        return `${cctvSystem === "ip" ? "IP camera / NVR" : "Analog HD / DVR"} system — only matching products are shown.`;
      }
      return undefined;
    }
    if (slotId === "motherboard" && socket) {
      return `Showing ${socket} motherboards for ${pickerProduct("cpu")?.name ?? "your CPU"}.`;
    }
    if (slotId === "cooler" && socket) {
      return `Showing CPU coolers that support ${socket}.`;
    }
    if (slotId === "ram" && memory) {
      return `Showing ${memory} memory for ${pickerProduct("motherboard")?.name ?? "your motherboard"}.`;
    }
    if (slotId === "storage" && socket) {
      return `M.2 NVMe storage works with both Intel and AMD — ${socket} platform selected.`;
    }
    return undefined;
  };

  const chooseProduct = (product: Product) => {
    if (!picker) return;
    const { slot, mode, targetSlug } = picker;
    const current = selection[slot.id] ?? [];

    if (slot.id === "camera" && mode === "add") {
      const cameraTotal = (selection.camera ?? []).reduce((sum, entry) => sum + entry.qty, 0);
      if (capacity && cameraTotal + 1 > capacity) {
        notify(`Your recorder supports ${capacity} cameras. Choose an 8-channel recorder to add more.`);
        return;
      }
    }

    let next: BuilderSelection;
    if (mode === "replace-entry" && targetSlug) {
      next = {
        ...selection,
        [slot.id]: current.map((entry) =>
          entry.slug === targetSlug ? { ...entry, slug: product.slug } : entry
        ),
      };
    } else if (mode === "add") {
      const existing = current.find((entry) => entry.slug === product.slug);
      next = existing
        ? {
            ...selection,
            [slot.id]: current.map((entry) =>
              entry.slug === product.slug ? { ...entry, qty: Math.min(16, entry.qty + 1) } : entry
            ),
          }
        : { ...selection, [slot.id]: [...current, { slug: product.slug, qty: 1 }] };
    } else {
      const qty = current[0]?.qty ?? 1;
      next = { ...selection, [slot.id]: [{ slug: product.slug, qty }] };
    }

    if (tab === "pc") {
      const pruned = prunePcSelection(next);
      next = pruned.selection;
      if (pruned.removed.length > 0) {
        notify(`Removed incompatible ${pruned.removed.join(", ")} after this change`);
      }
    } else {
      const pruned = pruneCctvSelection(next, cctvSystem);
      next = pruned.selection;
      if (pruned.removed.length > 0) {
        notify(`Removed incompatible ${pruned.removed.join(", ")} after this change`);
      }
    }

    setSelection(next);
    setPicker(null);
  };

  const removeEntry = (slotId: string, slug: string) => {
    updateSelection((previous) => ({
      ...previous,
      [slotId]: (previous[slotId] ?? []).filter((entry) => entry.slug !== slug),
    }));
  };

  const changeQty = (slotId: string, slug: string, delta: number) => {
    if (slotId === "camera" && delta > 0 && capacity) {
      const cameraTotal = (selection.camera ?? []).reduce((sum, entry) => sum + entry.qty, 0);
      if (cameraTotal + 1 > capacity) {
        notify(`Your recorder supports ${capacity} cameras. Choose an 8-channel recorder to add more.`);
        return;
      }
    }
    updateSelection((previous) => ({
      ...previous,
      [slotId]: (previous[slotId] ?? []).map((entry) =>
        entry.slug === slug
          ? { ...entry, qty: Math.max(1, Math.min(16, entry.qty + delta)) }
          : entry
      ),
    }));
  };

  const changeCctvSystem = (next: CctvSystem) => {
    if (next === cctvSystem) return;
    const pruned = pruneCctvSelection(cctvSelection, next);
    setCctvSystem(next);
    setCctvSelection(pruned.selection);
    if (pruned.removed.length > 0) {
      notify(
        `Removed ${pruned.removed.join(", ")} — not compatible with ${
          next === "ip" ? "IP / NVR" : "Analog HD / DVR"
        }`
      );
    }
  };

  const addBuild = () => {
    if (stats.items === 0) {
      notify("Choose at least one product first");
      return;
    }
    if (stats.missing.length > 0) {
      notify(`Select ${stats.missing.map((slot) => slot.label).join(", ")} to complete this build`);
      return;
    }
    if (note.trim()) {
      window.localStorage.setItem("dm_builder_note", note.trim());
    } else {
      window.localStorage.removeItem("dm_builder_note");
    }
    slots.forEach((slot) => {
      (selection[slot.id] ?? []).forEach((entry) => addToCart(entry.slug, entry.qty, false));
    });
    openCart();
  };

  const switchTab = (next: "pc" | "cctv") => {
    setTab(next);
    setPicker(null);
  };

  return (
    <>
      <section className="border-b border-ink-100 bg-gradient-to-br from-white via-brand-50/40 to-sky-50/60">
        <div className="container-page flex items-center justify-center py-3.5">
          <h1 className="sr-only">{tab === "pc" ? "PC builder" : "CC camera builder"}</h1>

          <div className="inline-flex rounded-2xl border border-ink-100 bg-white p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => switchTab("pc")}
              className={cn(
                "flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] font-bold transition",
                tab === "pc"
                  ? "bg-gradient-to-r from-brand-700 to-brand-500 text-white shadow-md"
                  : "text-ink-500 hover:bg-ink-50 hover:text-ink-800"
              )}
            >
              <Cpu size={16} />
              PC builder
            </button>
            <button
              type="button"
              onClick={() => switchTab("cctv")}
              className={cn(
                "flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] font-bold transition",
                tab === "cctv"
                  ? "bg-gradient-to-r from-cyan-500 to-brand-700 text-white shadow-md"
                  : "text-ink-500 hover:bg-ink-50 hover:text-ink-800"
              )}
            >
              <Camera size={16} />
              CC camera builder
            </button>
          </div>
        </div>
      </section>

      <div className="container-page pb-24 pt-4 lg:pb-10 lg:pt-5">
        {tab === "cctv" && (
          <div className="mb-3 flex flex-col gap-2 rounded-2xl border border-brand-100 bg-brand-50/60 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-brand-700">CCTV system</span>
              <div className="inline-flex rounded-lg border border-brand-100 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => changeCctvSystem("analog")}
                  title="Analog HD cameras with a DVR"
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-[10.5px] font-bold transition",
                    cctvSystem === "analog"
                      ? "bg-brand-700 text-white"
                      : "text-ink-500 hover:bg-brand-50 hover:text-brand-700"
                  )}
                >
                  Analog HD · DVR
                </button>
                <button
                  type="button"
                  onClick={() => changeCctvSystem("ip")}
                  title="IP cameras with an NVR"
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-[10.5px] font-bold transition",
                    cctvSystem === "ip"
                      ? "bg-brand-700 text-white"
                      : "text-ink-500 hover:bg-brand-50 hover:text-brand-700"
                  )}
                >
                  IP · NVR
                </button>
              </div>
            </div>
            <p className="text-[10px] leading-relaxed text-brand-900/70">
              Switching system removes cameras, recorder, power, connectors and cable that do not match.
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-ink-100 bg-white p-3.5 shadow-[0_1px_2px_rgba(11,18,36,0.04)]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-[11.5px] font-semibold text-ink-600">
              <input
                type="checkbox"
                checked={hideUnconfigured}
                onChange={(event) => setHideUnconfigured(event.target.checked)}
                className="h-3.5 w-3.5 accent-brand-600"
              />
              {hideUnconfigured ? <EyeOff size={13} className="text-ink-400" /> : <Eye size={13} className="text-ink-400" />}
              Hide unconfigured components
            </label>

            <div className="ml-auto flex flex-wrap items-center gap-2 sm:gap-3">
              {tab === "pc" ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-ink-100 bg-ink-50/70 px-2.5 py-1.5">
                  <Zap size={13} className="text-amber-500" />
                  <span className="text-[12px] font-extrabold text-ink-900">{stats.watts}W</span>
                  <span className="hidden text-[10px] font-semibold text-ink-400 sm:inline">Estimated wattage</span>
                  <span className="rounded bg-amber-100 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-amber-700">
                    Beta
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-ink-100 bg-ink-50/70 px-2.5 py-1.5">
                  <Camera size={13} className="text-brand-600" />
                  <span className="text-[12px] font-extrabold text-ink-900">{stats.cameras}</span>
                  <span className="text-[10px] font-semibold text-ink-400">
                    cameras{capacity ? ` · ${capacity}-channel recorder` : ""}
                  </span>
                </div>
              )}

              <div className="flex items-baseline gap-2 rounded-lg border border-ink-100 bg-white px-3 py-1.5">
                <span className="font-display text-[16px] font-extrabold text-ink-900">{formatBDT(stats.total)}</span>
                <span className="text-[10.5px] font-semibold text-ink-400">
                  {stats.items} {stats.items === 1 ? "item" : "items"}
                </span>
              </div>

              <button
                type="button"
                onClick={addBuild}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-500 px-3.5 text-[11.5px] font-bold text-white shadow-[0_8px_20px_-10px_rgba(0,38,175,0.9)] transition hover:from-brand-800 hover:to-brand-600"
              >
                <ShoppingCart size={13} />
                Add build to cart
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-ink-50 pt-2.5">
            <span className="text-[10px] font-semibold text-ink-400">
              Required components: {configuredRequired}/{requiredTotal}
            </span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${requiredTotal === 0 ? 100 : (configuredRequired / requiredTotal) * 100}%` }}
              />
            </div>
            {stats.missing.length > 0 ? (
              <span className="text-[10px] font-medium text-ink-400">
                Still needed: {stats.missing.map((slot) => slot.label).join(", ")}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                <ShieldCheck size={11} /> All required parts selected
              </span>
            )}
            {stats.items > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelection({});
                  notify("Build cleared");
                }}
                className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold text-ink-400 transition hover:text-red-600"
              >
                <Trash2 size={11} />
                Clear build
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {groups.map((group) => {
            const groupSlots = slots.filter((slot) => slot.group === group);
            const visibleSlots = hideUnconfigured
              ? groupSlots.filter((slot) => (selection[slot.id]?.length ?? 0) > 0)
              : groupSlots;
            if (visibleSlots.length === 0) return null;

            return (
              <section key={group} className="overflow-hidden rounded-2xl border border-ink-100 bg-white">
                <div className="flex items-center justify-between border-b border-ink-100 bg-ink-50/50 px-4 py-2.5">
                  <h2 className="font-display text-[13px] font-bold text-ink-900">{group}</h2>
                  <span className="text-[10px] font-semibold text-ink-400">
                    {groupSlots.filter((slot) => (selection[slot.id]?.length ?? 0) > 0).length}/{groupSlots.length} selected
                  </span>
                </div>

                <div className="divide-y divide-ink-100">
                  {visibleSlots.map((slot) => {
                    const entries = selection[slot.id] ?? [];
                    const rows = entries
                      .map((entry) => ({ entry, product: getProduct(entry.slug) }))
                      .filter((row): row is { entry: BuilderEntry; product: Product } => Boolean(row.product));
                    const price = rows.reduce((sum, row) => sum + row.product.price * row.entry.qty, 0);
                    const isSystemLocked = tab === "cctv" && cctvSystemSlots.includes(slot.id);

                    return (
                      <div
                        key={slot.id}
                        className="grid gap-2.5 px-4 py-3 transition hover:bg-ink-50/30 sm:grid-cols-[150px_minmax(0,1fr)_110px] sm:items-start"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[12.5px] font-bold text-ink-900">{slot.label}</p>
                            {slot.required ? (
                              <span className="rounded border border-red-200 bg-red-50 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-red-600">
                                Required
                              </span>
                            ) : (
                              <span className="rounded border border-ink-200 bg-ink-50 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-ink-400">
                                Optional
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[10px] leading-snug text-ink-400">{slot.note}</p>
                          {slot.id === "recorder" && capacity ? (
                            <p className="mt-0.5 text-[9.5px] font-semibold text-brand-600">Supports up to {capacity} cameras</p>
                          ) : null}
                        </div>

                        <div className="min-w-0">
                          {rows.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => setPicker({ slot, mode: "replace" })}
                              title={`Choose ${slot.label}${isSystemLocked ? ` for ${cctvSystem === "ip" ? "IP" : "analog HD"}` : ""}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-700 transition hover:border-brand-400 hover:bg-brand-100"
                            >
                              <Plus size={12} />
                              Choose {slot.label}
                            </button>
                          ) : (
                            <div className="space-y-2">
                              {rows.map(({ entry, product }) => (
                                <div
                                  key={product.slug}
                                  className="flex items-center gap-2.5 rounded-xl border border-ink-100 bg-white p-2"
                                >
                                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-ink-100 bg-white">
                                    <Image
                                      src={product.images[0]}
                                      alt={product.name}
                                      fill
                                      sizes="48px"
                                      className="object-contain p-1"
                                    />
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[11.5px] font-semibold text-ink-900">{product.name}</p>
                                    <p className="truncate text-[9.5px] text-ink-400">
                                      {product.highlights.slice(0, 2).join(" · ")}
                                    </p>
                                  </div>

                                  {slot.qtyLabel && (
                                    <div className="flex shrink-0 items-center gap-1 rounded-lg border border-ink-200 bg-white">
                                      <button
                                        type="button"
                                        onClick={() => changeQty(slot.id, product.slug, -1)}
                                        aria-label={`Decrease quantity of ${product.name}`}
                                        title={`Remove one ${product.name}`}
                                        className="grid h-7 w-7 place-items-center rounded-l-lg text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
                                      >
                                        <Minus size={11} />
                                      </button>
                                      <span className="min-w-[20px] text-center text-[11px] font-bold text-ink-900">
                                        {entry.qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => changeQty(slot.id, product.slug, 1)}
                                        aria-label={`Increase quantity of ${product.name}`}
                                        title={`Add one more ${product.name}`}
                                        className="grid h-7 w-7 place-items-center rounded-r-lg text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
                                      >
                                        <Plus size={11} />
                                      </button>
                                    </div>
                                  )}

                                  <div className="flex shrink-0 items-center gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => setPicker({ slot, mode: "replace-entry", targetSlug: product.slug })}
                                      aria-label={`Replace ${product.name}`}
                                      title={`Replace ${product.name}`}
                                      className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-brand-50 hover:text-brand-600"
                                    >
                                      <RefreshCw size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeEntry(slot.id, product.slug)}
                                      aria-label={`Remove ${product.name}`}
                                      title={`Remove ${product.name}`}
                                      className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                                    >
                                      <X size={13} />
                                    </button>
                                  </div>
                                </div>
                              ))}

                              {slot.multi && slot.addLabel && (
                                <button
                                  type="button"
                                  onClick={() => setPicker({ slot, mode: "add" })}
                                  title={`Add another ${slot.label}`}
                                  className="inline-flex items-center gap-1 text-[10.5px] font-bold text-brand-600 transition hover:text-brand-800"
                                >
                                  <Plus size={11} />
                                  {slot.addLabel}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 sm:block sm:text-right">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-400 sm:hidden">
                            Line total
                          </span>
                          <span className="text-[12.5px] font-extrabold text-ink-900">
                            {rows.length > 0 ? formatBDT(price) : "—"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-4 rounded-2xl border border-ink-100 bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label htmlFor="builder-note" className="text-[12px] font-bold text-ink-900">
                Extra requirements (optional)
              </label>
              <p className="mt-0.5 text-[10px] leading-relaxed text-ink-400">
                Anything that is not listed above. We save this with the build and pre-fill it in your checkout note.
              </p>
            </div>
            {note.trim() && (
              <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-100">
                Added to build
              </span>
            )}
          </div>
          <textarea
            id="builder-note"
            value={note}
            onChange={(event) => setNotes((previous) => ({ ...previous, [tab]: event.target.value }))}
            rows={2}
            placeholder={
              tab === "pc"
                ? "e.g. White build, quieter fans, Windows installation, delivery date…"
                : "e.g. 6 cable runs, 2 outdoor cameras, installation date, DVR placement…"
            }
            className="field mt-2 resize-y"
          />
        </div>

        {tab === "cctv" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 px-4 py-3">
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-brand-900/80">
              <Info size={14} className="mt-0.5 shrink-0 text-brand-600" />
              Camera prices are per unit. Cable, connectors and installation are quoted after a free site survey.
            </p>
            <a
              href={brand.supportPhoneHref}
              title="Call DigitalMart for a CCTV site survey"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-brand-800"
            >
              <Phone size={12} />
              Book a survey
            </a>
          </div>
        )}

        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "How choosing works", body: "Pick any part, then use the replace or remove icons to change it. Required parts are marked in red." },
            { title: "Automatic compatibility", body: "Changing the CPU, motherboard or CCTV system removes parts that cannot work with the new selection." },
            { title: "Delivery", body: "Dhaka metro ৳80, outside Dhaka ৳120, express ৳250. Weight and exact location may adjust the final charge." },
            { title: "Warranty", body: "Every component carries its official warranty. Keep the invoice for claims." },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-ink-100 bg-white p-3.5">
              <p className="text-[11.5px] font-bold text-ink-900">{item.title}</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-ink-500">{item.body}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-[17px] font-extrabold leading-none text-ink-900">{formatBDT(stats.total)}</p>
            <p className="mt-0.5 text-[10px] font-semibold text-ink-400">
              {stats.items} items · {tab === "pc" ? `${stats.watts}W` : `${stats.cameras} cameras`}
            </p>
          </div>
          <button
            type="button"
            onClick={addBuild}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-700 to-brand-500 px-4 text-[12px] font-bold text-white shadow-[0_8px_20px_-10px_rgba(0,38,175,0.9)]"
          >
            <ShoppingCart size={14} />
            Add build
          </button>
        </div>
      </div>

      {picker && (
        <ProductPicker
          key={`${picker.slot.id}-${picker.mode}-${picker.targetSlug ?? "none"}`}
          slot={picker.slot}
          mode={picker.mode}
          options={pickerOptions}
          contextNote={compatibilityNote(picker.slot.id)}
          selection={selection}
          onClose={() => setPicker(null)}
          onChoose={chooseProduct}
        />
      )}
    </>
  );
}

function ProductPicker({
  slot,
  mode,
  options,
  contextNote,
  selection,
  onClose,
  onChoose,
}: {
  slot: BuilderSlot;
  mode: PickerState["mode"];
  options: Product[];
  contextNote?: string;
  selection: BuilderSelection;
  onClose: () => void;
  onChoose: (product: Product) => void;
}) {
  const [query, setQuery] = useState("");
  const { brands } = useCatalog();
  const brandLabel = (slug: string) => brands.find((item) => item.slug === slug)?.name ?? brandName(slug);
  const selectedSlugs = new Set((selection[slot.id] ?? []).map((entry) => entry.slug));
  const filtered = options.filter((product) => {
    if (!query.trim()) return true;
    const haystack = [product.name, brandLabel(product.brand), ...product.highlights].join(" ").toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center p-0 sm:items-center sm:p-4" role="presentation">
      <div className="absolute inset-0 bg-ink-950/55 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Choose ${slot.label}`}
        className="animate-mega-in relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink-100 px-4 py-3.5">
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-brand-600">
              {mode === "add" ? "Add another" : mode === "replace-entry" ? "Replace product" : "Choose component"}
            </p>
            <h2 className="mt-0.5 font-display text-[17px] font-extrabold text-ink-900">{slot.label}</h2>
            <p className="text-[10.5px] text-ink-400">
              {options.length} compatible options · official warranty · nationwide delivery
            </p>
            {contextNote && (
              <p className="mt-1 flex items-start gap-1 text-[9.5px] font-semibold leading-snug text-brand-700">
                <Info size={11} className="mt-0.5 shrink-0" />
                {contextNote}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product picker"
            title="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-400 transition hover:bg-ink-50 hover:text-ink-900"
          >
            <X size={18} />
          </button>
        </div>

        <div className="border-b border-ink-100 px-4 py-2.5">
          <label className="flex items-center gap-2 rounded-lg border border-ink-200 bg-ink-50/60 px-3 py-2 focus-within:border-brand-300 focus-within:bg-white">
            <Search size={14} className="shrink-0 text-ink-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${slot.label.toLowerCase()}…`}
              className="w-full bg-transparent text-[12px] text-ink-800 outline-none placeholder:text-ink-400"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="text-ink-400 hover:text-ink-700"
              >
                <X size={13} />
              </button>
            )}
          </label>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-[12px] leading-relaxed text-ink-400">
              {options.length === 0
                ? "No compatible products for this build. Change the CPU, motherboard or CCTV system and try again."
                : `No products match “${query}”.`}
            </p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((product) => {
                const selected = selectedSlugs.has(product.slug);
                return (
                  <li key={product.slug}>
                    <button
                      type="button"
                      onClick={() => onChoose(product)}
                      title={`Select ${product.name}`}
                      className={cn(
                        "group flex w-full items-center gap-3 rounded-xl border px-2.5 py-2.5 text-left transition hover:border-brand-200 hover:bg-brand-50/50",
                        selected ? "border-brand-200 bg-brand-50/40" : "border-transparent"
                      )}
                    >
                      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-ink-100 bg-white">
                        <Image
                          src={product.images[0]}
                          alt={product.name}
                          fill
                          sizes="56px"
                          className="object-contain p-1.5"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-[12px] font-bold text-ink-900">{product.name}</span>
                          {selected && (
                            <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-white">
                              Selected
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-ink-400">
                          {brandLabel(product.brand)} · {product.highlights.slice(0, 3).join(" · ")}
                        </span>
                        <span className="mt-0.5 block text-[9.5px] text-ink-400">{product.warranty}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-[12.5px] font-extrabold text-ink-900">{formatBDT(product.price)}</span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1 text-[10px] font-bold text-white transition group-hover:bg-brand-700">
                          {selected ? "Choose again" : "Select"}
                          <ChevronRight size={11} />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-ink-100 bg-ink-50/60 px-4 py-2.5">
          <p className="flex items-center gap-1.5 text-[9.5px] text-ink-400">
            <ShieldCheck size={12} className="text-emerald-500" />
            Only parts compatible with this build are listed.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[10.5px] font-semibold text-ink-600 transition hover:border-ink-300 hover:text-ink-900"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
