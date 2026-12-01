"use client";

import { useMemo, useState } from "react";
import { Copy, Eye, EyeOff, Info, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import { catalogId, slugify, type CatalogBrand } from "@/lib/catalog";
import { AdminCard, AdminImageInput, Toggle } from "./ui";
import { cn } from "@/lib/utils";

type Draft = {
  id: string;
  slug: string;
  name: string;
  origin: string;
  note: string;
  logo: string;
  visible: boolean;
};

const emptyDraft = (): Draft => ({
  id: catalogId("brand"),
  slug: "",
  name: "",
  origin: "",
  note: "",
  logo: "",
  visible: true,
});

function DraftForm({
  draft,
  onChange,
  onSave,
  onCancel,
  saving,
  title,
}: {
  draft: Draft;
  onChange: (next: Draft) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
  title: string;
}) {
  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50/40 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-bold text-ink-900">{title}</h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-white hover:text-ink-700"
        >
          <X size={14} />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Brand name</span>
          <input
            value={draft.name}
            onChange={(event) => {
              const name = event.target.value;
              const next = { ...draft, name };
              if (!draft.slug || draft.slug === slugify(draft.name)) next.slug = slugify(name);
              onChange(next);
            }}
            placeholder="e.g. Logitech"
            className="field h-9 py-0 text-[12.5px]"
            autoFocus
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
            URL slug
          </span>
          <input
            value={draft.slug}
            onChange={(event) => onChange({ ...draft, slug: slugify(event.target.value) })}
            placeholder="logitech"
            className="field h-9 py-0 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Origin</span>
          <input
            value={draft.origin}
            onChange={(event) => onChange({ ...draft, origin: event.target.value })}
            placeholder="e.g. Switzerland"
            className="field h-9 py-0 text-[12.5px]"
          />
        </label>
        <AdminImageInput
          label="Brand logo (optional)"
          value={draft.logo}
          onChange={(logo) => onChange({ ...draft, logo })}
          hint="Shown on the brand page and directory. PNG or SVG with transparent background works best."
        />
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
            Short description
          </span>
          <textarea
            value={draft.note}
            onChange={(event) => onChange({ ...draft, note: event.target.value })}
            rows={2}
            placeholder="What this brand is known for — shown on the brand page."
            className="field py-2 text-[12.5px]"
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-[11.5px] font-semibold text-ink-600">
          <Toggle
            checked={draft.visible}
            onChange={(visible) => onChange({ ...draft, visible })}
            label="Visible on storefront"
          />
          Visible on storefront
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-600 transition hover:border-ink-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!draft.name.trim() || saving}
            className="rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-4 py-2 text-[11.5px] font-bold text-white transition hover:from-brand-800 hover:to-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save brand"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function BrandsManager() {
  const { mounted, brands, products, saveBrand, deleteBrand } = useCatalog();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((product) => map.set(product.brand, (map.get(product.brand) ?? 0) + 1));
    return map;
  }, [products]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...brands]
      .sort((a, b) => (counts.get(b.slug) ?? 0) - (counts.get(a.slug) ?? 0) || a.name.localeCompare(b.name))
      .filter(
        (brand) =>
          !q ||
          brand.name.toLowerCase().includes(q) ||
          brand.slug.includes(q) ||
          brand.origin.toLowerCase().includes(q)
      );
  }, [brands, counts, query]);

  const hidden = brands.filter((brand) => !brand.visible).length;
  const inUse = brands.filter((brand) => (counts.get(brand.slug) ?? 0) > 0).length;
  const unmapped = products.filter((product) => !brands.some((brand) => brand.slug === product.brand)).length;

  const startCreate = () => {
    setDraft(emptyDraft());
    setQuery("");
  };

  const startEdit = (brand: CatalogBrand) => {
    setDraft({ ...brand });
  };

  const duplicate = (brand: CatalogBrand) => {
    setDraft({
      ...brand,
      id: catalogId("brand"),
      name: `${brand.name} (Copy)`,
      slug: slugify(`${brand.slug}-copy-${Date.now().toString(36).slice(-4)}`),
      visible: false,
    });
  };

  const save = () => {
    if (!draft || !draft.name.trim()) return;
    const slug = draft.slug || slugify(draft.name) || catalogId("brand");
    setSaving(true);
    saveBrand({
      ...draft,
      slug,
      name: draft.name.trim(),
      origin: draft.origin.trim(),
      note: draft.note.trim(),
    });
    setSaving(false);
    setDraft(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Catalog</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Brands</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Add, rename, duplicate or hide brands. They feed the product form, header mega menu, brand strip and
            brand pages.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative block w-full max-w-[220px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search brands…"
              className="field h-9 w-full py-0 pl-9 text-[12.5px]"
            />
          </label>
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white transition hover:from-brand-800 hover:to-brand-700"
          >
            <Plus size={13} /> Add brand
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {(
          [
            { label: "Total brands", value: brands.length, tone: "bg-brand-700 text-white" },
            { label: "In use", value: inUse, tone: "bg-emerald-600 text-white" },
            { label: "Hidden", value: hidden, tone: "bg-ink-100 text-ink-600" },
            { label: "Unmapped products", value: unmapped, tone: unmapped ? "bg-amber-500 text-white" : "bg-ink-100 text-ink-600" },
          ] as { label: string; value: number; tone: string }[]
        ).map((item) => (
          <div key={item.label} className="rounded-xl border border-ink-100 bg-white px-3 py-2.5 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">{item.label}</p>
            <div className="mt-1 flex items-center gap-2">
              <span className={cn("rounded-md px-2 py-0.5 font-display text-[16px] font-extrabold", item.tone)}>
                {item.value}
              </span>
            </div>
          </div>
        ))}
      </div>

      {draft && (
        <DraftForm
          draft={draft}
          onChange={setDraft}
          onSave={save}
          onCancel={() => setDraft(null)}
          saving={saving}
          title={brands.some((brand) => brand.id === draft.id) ? "Edit brand" : "New brand"}
        />
      )}

      <AdminCard
        title="Brand directory"
        description={`${brands.length} brands · ${inUse} with products${hidden ? ` · ${hidden} hidden` : ""}.`}
      >
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-12 animate-pulse rounded-lg bg-ink-100" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
            {query.trim() ? `No brands match “${query}”.` : "No brands yet — add one above."}
          </p>
        ) : (
          <div className="divide-y divide-ink-100">
            {rows.map((brand) => {
              const count = counts.get(brand.slug) ?? 0;
              return (
                <div key={brand.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-ink-50">
                    {brand.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- admin-supplied brand logo
                      <img src={brand.logo} alt="" className="h-6 w-6 object-contain" />
                    ) : (
                      <span className="font-display text-[14px] font-extrabold text-ink-500">
                        {brand.name.charAt(0)}
                      </span>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-bold text-ink-900">
                      {brand.name}
                      {!brand.visible && (
                        <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-ink-500">
                          Hidden
                        </span>
                      )}
                    </p>
                    <p className="truncate text-[10.5px] text-ink-400">
                      /brand/{brand.slug}
                      {brand.origin ? ` · ${brand.origin}` : ""}
                      {brand.note ? ` · ${brand.note}` : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-md px-2 py-1 text-[10.5px] font-bold",
                      count > 0 ? "bg-emerald-50 text-emerald-700" : "bg-ink-50 text-ink-400"
                    )}
                  >
                    {count} product{count === 1 ? "" : "s"}
                  </span>
                  <span className="flex items-center gap-0.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={brand.visible}
                      aria-label={`${brand.visible ? "Hide" : "Show"} ${brand.name}`}
                      onClick={() => saveBrand({ ...brand, visible: !brand.visible })}
                      className={cn(
                        "grid h-8 w-8 place-items-center rounded-lg transition",
                        brand.visible ? "text-brand-600 hover:bg-brand-50" : "text-ink-300 hover:bg-ink-100"
                      )}
                    >
                      {brand.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${brand.name}`}
                      onClick={() => startEdit(brand)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Duplicate ${brand.name}`}
                      onClick={() => duplicate(brand)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${brand.name}`}
                      onClick={() => {
                        const hint =
                          count > 0
                            ? `Delete "${brand.name}"? ${count} product${count === 1 ? "" : "s"} still use this brand — they stay saved but lose the brand filter.`
                            : `Delete "${brand.name}"?`;
                        if (window.confirm(hint)) deleteBrand(brand.id);
                      }}
                      className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {draft === null && rows.length > 0 && (
          <p className="mt-4 flex items-start gap-1.5 rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
            <Info size={12} className="mt-0.5 shrink-0" />
            Duplicating creates a draft copy that stays hidden until you publish it. New brands appear in the product
            form immediately.
          </p>
        )}
      </AdminCard>
    </div>
  );
}
