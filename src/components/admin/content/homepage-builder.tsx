"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  ImageIcon,
  LayoutTemplate,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
} from "lucide-react";
import { useContent } from "@/components/content-provider";
import { uploadImageFile } from "@/lib/image";
import {
  PRODUCT_MODE_LABELS,
  ROW_TYPE_LABELS,
  WHY_ANIMATION_OPTIONS,
  WHY_ICON_OPTIONS,
  contentId,
  createHomeRow,
  type HeroSlideContent,
  type HomeRow,
  type HomeRowType,
  type ProductRowMode,
  type SideCard,
  type WhyAnimation,
  type WhyIconKey,
  type WhyItem,
} from "@/lib/content";
import { brands, categories, products } from "@/lib/data";
import { AdminCard, AdminInput } from "../ui";
import { cn } from "@/lib/utils";

const rowIcon: Record<HomeRowType, string> = {
  hero: "▣",
  why: "✓",
  categories: "▤",
  products: "◫",
  banner: "▭",
  brands: "◈",
};

function rowSummary(row: HomeRow) {
  switch (row.type) {
    case "hero":
      return `${row.slides.length} slides · ${row.sideCards.length} side cards`;
    case "why":
      return `${row.items.length} benefits · ${row.title || "Untitled"}`;
    case "categories":
      return row.categorySlugs.length ? `${row.categorySlugs.length} selected categories` : "All categories";
    case "products":
      return `${PRODUCT_MODE_LABELS[row.mode]} · ${row.mode === "custom" ? `${row.productIds.length} picked` : `max ${row.limit}`}`;
    case "banner":
      return row.image ? row.caption || row.link : "No image yet";
    case "brands":
      return row.brandSlugs.length ? `${row.brandSlugs.length} brands` : "All brands";
  }
}

function ImageInput({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  return (
    <div>
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <div className="flex items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <ImageIcon size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="/images/hero/x.png or https://…"
            className="field h-9 w-full min-w-0 py-0 pl-8 text-[12px]"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
          <Plus size={12} /> Upload
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void uploadImageFile(file).then(onChange);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {hint && <span className="mt-1 block text-[10.5px] text-ink-400">{hint}</span>}
    </div>
  );
}

function CheckboxList({
  options,
  selected,
  onToggle,
  emptyLabel,
  searchable = false,
}: {
  options: { value: string; label: string; sub?: string }[];
  selected: string[];
  onToggle: (value: string) => void;
  emptyLabel: string;
  searchable?: boolean;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(q) || (option.sub ?? "").toLowerCase().includes(q)
    );
  }, [options, query]);

  return (
    <div>
      {searchable && (
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter list…"
          className="field mb-2 h-8 w-full py-0 text-[12px]"
        />
      )}
      <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-ink-100 bg-white p-2">
        {filtered.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] transition",
                checked ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-50"
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(option.value)}
                className="h-3.5 w-3.5 accent-[var(--color-brand-600)]"
              />
              <span className="min-w-0 flex-1 truncate font-semibold">{option.label}</span>
              {option.sub && <span className="shrink-0 text-[10px] text-ink-400">{option.sub}</span>}
            </label>
          );
        })}
        {filtered.length === 0 && <p className="px-2 py-3 text-[11.5px] text-ink-400">No matches.</p>}
      </div>
      <p className="mt-1 text-[10.5px] text-ink-400">
        {selected.length === 0 ? emptyLabel : `${selected.length} selected`}
      </p>
    </div>
  );
}

function HeroEditor({ row, update }: { row: Extract<HomeRow, { type: "hero" }>; update: (patch: Record<string, unknown>) => void }) {
  const [openSlide, setOpenSlide] = useState<string | null>(row.slides[0]?.id ?? null);

  const patchSlide = (id: string, patch: Partial<HeroSlideContent>) =>
    update({ slides: row.slides.map((slide) => (slide.id === id ? { ...slide, ...patch } : slide)) });

  const moveSlide = (id: string, direction: -1 | 1) => {
    const index = row.slides.findIndex((slide) => slide.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= row.slides.length) return;
    const slides = [...row.slides];
    [slides[index], slides[target]] = [slides[target], slides[index]];
    update({ slides });
  };

  const addSlide = () => {
    const slide: HeroSlideContent = {
      id: contentId("slide"),
      eyebrow: "New offer",
      title: "Your headline",
      highlight: "highlight line",
      description: "",
      cta: "Shop now",
      href: "/products",
      secondaryCta: "",
      secondaryHref: "",
      image: "/images/hero/gaming-hero.png",
      theme: "dark",
      accent: "",
      height: 430,
      fit: "contain",
    };
    update({ slides: [...row.slides, slide] });
    setOpenSlide(slide.id);
  };

  const patchCard = (id: string, patch: Partial<SideCard>) =>
    update({ sideCards: row.sideCards.map((card) => (card.id === id ? { ...card, ...patch } : card)) });

  const addCard = () => {
    const card: SideCard = {
      id: contentId("side"),
      eyebrow: "Highlight",
      title: "Side card title",
      text: "",
      cta: "Learn more",
      href: "/products",
      tone: "brand",
    };
    update({ sideCards: [...row.sideCards, card] });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">Slides ({row.slides.length})</p>
        <button type="button" onClick={addSlide} className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-[11px] font-bold text-white">
          <Plus size={12} /> Add slide
        </button>
      </div>

      <div className="space-y-2">
        {row.slides.map((slide, index) => {
          const open = openSlide === slide.id;
          return (
            <div key={slide.id} className="rounded-xl border border-ink-100 bg-white">
              <div className="flex items-center gap-2 px-2.5 py-2">
                <button
                  type="button"
                  onClick={() => setOpenSlide(open ? null : slide.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  {open ? <ChevronUp size={14} className="text-ink-400" /> : <ChevronDown size={14} className="text-ink-400" />}
                  <span className="text-[10px] font-bold text-ink-400">#{index + 1}</span>
                  <span className="truncate text-[12.5px] font-bold text-ink-900">{slide.title || "Untitled slide"}</span>
                  <span className="ml-auto shrink-0 text-[10px] text-ink-400">{slide.theme}</span>
                </button>
                <div className="flex items-center">
                  <button type="button" aria-label="Move slide up" onClick={() => moveSlide(slide.id, -1)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100">
                    <ArrowUp size={13} />
                  </button>
                  <button type="button" aria-label="Move slide down" onClick={() => moveSlide(slide.id, 1)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100">
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete slide"
                    onClick={() => {
                      if (window.confirm("Delete this slide?")) {
                        update({ slides: row.slides.filter((item) => item.id !== slide.id) });
                      }
                    }}
                    className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {open && (
                <div className="space-y-3 border-t border-ink-100 p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <AdminInput label="Tag / eyebrow" value={slide.eyebrow} onChange={(eyebrow) => patchSlide(slide.id, { eyebrow })} />
                    <AdminInput label="Accent badge (optional)" value={slide.accent} onChange={(accent) => patchSlide(slide.id, { accent })} />
                    <AdminInput label="Heading" value={slide.title} onChange={(title) => patchSlide(slide.id, { title })} />
                    <AdminInput label="Highlight line" value={slide.highlight} onChange={(highlight) => patchSlide(slide.id, { highlight })} hint="Rendered in gradient colour under the heading." />
                  </div>
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Text</span>
                    <textarea
                      value={slide.description}
                      onChange={(event) => patchSlide(slide.id, { description: event.target.value })}
                      rows={2}
                      className="field w-full py-2 text-[12.5px]"
                    />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <AdminInput label="Button text" value={slide.cta} onChange={(cta) => patchSlide(slide.id, { cta })} />
                    <AdminInput label="Button link" value={slide.href} onChange={(href) => patchSlide(slide.id, { href })} placeholder="/category/laptops" />
                    <AdminInput label="Secondary button text" value={slide.secondaryCta} onChange={(secondaryCta) => patchSlide(slide.id, { secondaryCta })} placeholder="Optional" />
                    <AdminInput label="Secondary button link" value={slide.secondaryHref} onChange={(secondaryHref) => patchSlide(slide.id, { secondaryHref })} placeholder="Optional" />
                  </div>
                  <ImageInput
                    label="Banner / background image"
                    value={slide.image}
                    onChange={(image) => patchSlide(slide.id, { image })}
                    hint="Any image size works — the preview below always shows the full banner."
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <AdminInput
                      label="Slide height (px)"
                      value={String(slide.height)}
                      onChange={(value) => patchSlide(slide.id, { height: Math.max(240, Number(value.replace(/[^\d]/g, "")) || 430) })}
                      hint="Desktop height; mobile scales automatically."
                    />
                    <label className="block">
                      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Image fit</span>
                      <select
                        value={slide.fit}
                        onChange={(event) => patchSlide(slide.id, { fit: event.target.value as "cover" | "contain" })}
                        className="field h-9 w-full py-0 text-[12.5px]"
                      >
                        <option value="contain">Show full image (contain)</option>
                        <option value="cover">Fill slide (cover)</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Theme</span>
                      <select
                        value={slide.theme}
                        onChange={(event) => patchSlide(slide.id, { theme: event.target.value as "dark" | "light" })}
                        className="field h-9 w-full py-0 text-[12.5px]"
                      >
                        <option value="dark">Dark text background</option>
                        <option value="light">Light text background</option>
                      </select>
                    </label>
                  </div>
                  <div
                    className={cn(
                      "relative overflow-hidden rounded-xl border border-ink-100",
                      slide.theme === "dark" ? "bg-ink-900" : "bg-brand-50"
                    )}
                    style={{ height: `${Math.min(slide.height, 360)}px` }}
                  >
                    {slide.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URL
                      <img
                        src={slide.image}
                        alt=""
                        className={cn("h-full w-full", slide.fit === "contain" ? "object-contain" : "object-cover")}
                      />
                    ) : (
                      <div className="grid h-full place-items-center text-[11.5px] text-ink-400">No image selected</div>
                    )}
                    <span className="absolute left-3 top-3 rounded-md bg-black/55 px-2 py-1 text-[10px] font-bold text-white">
                      Full banner preview · {slide.height}px live height
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {row.slides.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 p-4 text-center text-[11.5px] text-ink-400">No slides yet — add one.</p>}
      </div>

      <div className="flex items-center justify-between border-t border-ink-100 pt-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">Side cards ({row.sideCards.length})</p>
        <button type="button" onClick={addCard} className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2.5 py-1.5 text-[11px] font-bold text-ink-700 hover:border-brand-300 hover:text-brand-700">
          <Plus size={12} /> Add side card
        </button>
      </div>
      <div className="space-y-2">
        {row.sideCards.map((card, index) => (
          <div key={card.id} className="rounded-xl border border-ink-100 bg-ink-50/40 p-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-[10px] font-bold text-ink-400">#{index + 1}</span>
              <span className="flex-1 truncate text-[12px] font-bold text-ink-800">{card.title || "Untitled card"}</span>
              <button
                type="button"
                aria-label="Delete side card"
                onClick={() => update({ sideCards: row.sideCards.filter((item) => item.id !== card.id) })}
                className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={13} />
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={card.eyebrow} onChange={(eyebrow) => patchCard(card.id, { eyebrow })} />
              <AdminInput label="Title" value={card.title} onChange={(title) => patchCard(card.id, { title })} />
              <AdminInput label="Text" value={card.text} onChange={(text) => patchCard(card.id, { text })} />
              <AdminInput label="Link" value={card.href} onChange={(href) => patchCard(card.id, { href })} />
              <AdminInput label="CTA text" value={card.cta} onChange={(cta) => patchCard(card.id, { cta })} />
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Tone</span>
                <select
                  value={card.tone}
                  onChange={(event) => patchCard(card.id, { tone: event.target.value as SideCard["tone"] })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  <option value="brand">Brand blue</option>
                  <option value="emerald">Emerald</option>
                  <option value="amber">Amber</option>
                </select>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomepageBuilder() {
  const { mounted, rows: savedRows, replaceRows, resetContent } = useContent();
  const [draftRows, setDraftRows] = useState<HomeRow[] | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [savedTick, setSavedTick] = useState(false);

  const rows = draftRows ?? savedRows;
  const dirty = draftRows !== null;

  const editRows = (updater: (list: HomeRow[]) => HomeRow[]) =>
    setDraftRows((current) => updater(current ?? savedRows));

  const moveRow = (id: string, direction: -1 | 1) =>
    editRows((list) => {
      const index = list.findIndex((row) => row.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const toggleRow = (id: string) =>
    editRows((list) => list.map((row) => (row.id === id ? { ...row, visible: !row.visible } : row)));

  const deleteRow = (id: string) => editRows((list) => list.filter((row) => row.id !== id));

  const addRow = (type: HomeRowType) => editRows((list) => [...list, createHomeRow(type)]);

  const updateRow = (id: string, patch: Record<string, unknown>) =>
    editRows((list) => list.map((row) => (row.id === id ? ({ ...row, ...patch } as HomeRow) : row)));

  const save = () => {
    if (!draftRows) return;
    replaceRows(draftRows);
    setDraftRows(null);
    setSavedTick(true);
    window.setTimeout(() => setSavedTick(false), 2200);
  };

  const discard = () => setDraftRows(null);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const categoryOptions = categories.map((category) => ({
    value: category.slug,
    label: category.name,
    sub: `${category.subcategories.length} subs`,
  }));
  const brandOptions = brands.map((brand) => ({ value: brand.slug, label: brand.name, sub: brand.origin }));
  const productOptions = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return products
      .filter((product) => !q || product.name.toLowerCase().includes(q) || product.sku.toLowerCase().includes(q))
      .slice(0, 60)
      .map((product) => ({ value: product.id, label: product.name, sub: product.sku }));
  }, [pickerQuery]);

  const toggleIn = (list: string[], value: string) =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const editor = (row: HomeRow) => {
    const update = (patch: Record<string, unknown>) => updateRow(row.id, patch);

    switch (row.type) {
      case "hero":
        return <HeroEditor row={row} update={update} />;
      case "why":
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Alignment</span>
                <select
                  value={row.align ?? "left"}
                  onChange={(event) => update({ align: event.target.value })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Font</span>
                <select
                  value={row.font ?? "sans"}
                  onChange={(event) => update({ font: event.target.value })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  <option value="sans">Default (Inter)</option>
                  <option value="display">Display (Manrope)</option>
                  <option value="bangla">Bangla (Hind Siliguri)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Title size</span>
                <select
                  value={row.titleSize ?? "md"}
                  onChange={(event) => update({ titleSize: event.target.value })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                  <option value="xl">Extra large</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Eyebrow size</span>
                <select
                  value={row.eyebrowSize ?? "md"}
                  onChange={(event) => update({ eyebrowSize: event.target.value })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </label>
            </div>
            <div className="space-y-1.5">
              {row.items.map((item: WhyItem, index) => (
                <div key={item.id} className="space-y-1.5 rounded-xl border border-ink-100 bg-white p-2">
                  <div className="grid grid-cols-[1fr_1fr_28px] items-center gap-1.5">
                    <select
                      value={item.icon ?? ""}
                      onChange={(event) =>
                        update({
                          items: row.items.map((entry) =>
                            entry.id === item.id ? { ...entry, icon: (event.target.value || undefined) as WhyIconKey | undefined } : entry
                          ),
                        })
                      }
                      aria-label={`Benefit ${index + 1} icon`}
                      className="field h-9 min-w-0 w-full py-0 text-[12px]"
                    >
                      <option value="">Emoji fallback</option>
                      {WHY_ICON_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={item.animation ?? "float"}
                      onChange={(event) =>
                        update({
                          items: row.items.map((entry) =>
                            entry.id === item.id ? { ...entry, animation: event.target.value as WhyAnimation } : entry
                          ),
                        })
                      }
                      aria-label={`Benefit ${index + 1} animation`}
                      className="field h-9 min-w-0 w-full py-0 text-[12px]"
                    >
                      {WHY_ANIMATION_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label} animation
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label="Remove benefit"
                      onClick={() => update({ items: row.items.filter((entry) => entry.id !== item.id) })}
                      className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="grid grid-cols-[46px_1fr] items-center gap-1.5 sm:grid-cols-[46px_1fr_1.4fr]">
                    <input
                      value={item.emoji}
                      onChange={(event) =>
                        update({ items: row.items.map((entry) => (entry.id === item.id ? { ...entry, emoji: event.target.value } : entry)) })
                      }
                      aria-label={`Benefit ${index + 1} emoji`}
                      title="Emoji fallback (used when no icon is chosen)"
                      className="field h-9 w-full py-0 text-center text-[14px]"
                    />
                    <input
                      value={item.title}
                      onChange={(event) =>
                        update({ items: row.items.map((entry) => (entry.id === item.id ? { ...entry, title: event.target.value } : entry)) })
                      }
                      placeholder="Title"
                      aria-label={`Benefit ${index + 1} title`}
                      className="field h-9 min-w-0 w-full py-0 text-[12px]"
                    />
                    <input
                      value={item.text}
                      onChange={(event) =>
                        update({ items: row.items.map((entry) => (entry.id === item.id ? { ...entry, text: event.target.value } : entry)) })
                      }
                      placeholder="Short text"
                      aria-label={`Benefit ${index + 1} text`}
                      className="field col-span-2 h-9 min-w-0 w-full py-0 text-[12px] sm:col-span-1"
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                update({
                  items: [
                    ...row.items,
                    { id: contentId("why"), emoji: "✨", icon: "sparkles", animation: "float", title: "", text: "" },
                  ],
                })
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink-200 py-2 text-[11.5px] font-semibold text-ink-600 hover:border-brand-300 hover:text-brand-700"
            >
              <Plus size={13} /> Add benefit
            </button>
          </div>
        );
      case "categories":
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
            </div>
            <AdminInput label="Description" value={row.description} onChange={(description) => update({ description })} />
            <CheckboxList
              options={categoryOptions}
              selected={row.categorySlugs}
              onToggle={(value) => update({ categorySlugs: toggleIn(row.categorySlugs, value) })}
              emptyLabel="Nothing selected — the live row shows every main category."
            />
          </div>
        );
      case "products":
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
              <AdminInput label="Description" value={row.description} onChange={(description) => update({ description })} />
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Section source</span>
                <select
                  value={row.mode}
                  onChange={(event) => update({ mode: event.target.value as ProductRowMode })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  {(Object.keys(PRODUCT_MODE_LABELS) as ProductRowMode[]).map((mode) => (
                    <option key={mode} value={mode}>
                      {PRODUCT_MODE_LABELS[mode]}
                    </option>
                  ))}
                </select>
              </label>
              <AdminInput label="How many products" value={String(row.limit)} onChange={(value) => update({ limit: Number(value.replace(/[^\d]/g, "")) || 10 })} />
              <AdminInput label="View-all link" value={row.href} onChange={(href) => update({ href })} />
            </div>
            {row.mode === "custom" && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                    Picked products ({row.productIds.length})
                  </span>
                  <input
                    value={pickerQuery}
                    onChange={(event) => setPickerQuery(event.target.value)}
                    placeholder="Search products…"
                    className="field h-8 w-44 py-0 text-[12px]"
                  />
                </div>
                <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-ink-100 bg-white p-2">
                  {productOptions.map((option) => {
                    const checked = row.productIds.includes(option.value);
                    return (
                      <label
                        key={option.value}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[12px]",
                          checked ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-50"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => update({ productIds: toggleIn(row.productIds, option.value) })}
                          className="h-3.5 w-3.5"
                        />
                        <span className="min-w-0 flex-1 truncate font-semibold">{option.label}</span>
                        <span className="shrink-0 text-[10px] text-ink-400">{option.sub}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
            <p className="rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
              Up-coming, Pre Order and Stock-out rows read the stock status from Catalog → Products. Latest and New pull
              the newest arrivals.
            </p>
          </div>
        );
      case "banner":
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Link" value={row.link} onChange={(link) => update({ link })} />
            </div>
            <AdminInput label="Caption" value={row.caption} onChange={(caption) => update({ caption })} />
            <ImageInput label="Banner image" value={row.image} onChange={(image) => update({ image })} hint="Any size is fine — preview shows the whole image." />
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Banner height (px)" value={String(row.height)} onChange={(value) => update({ height: Math.max(120, Number(value.replace(/[^\d]/g, "")) || 220) })} />
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Image fit</span>
                <select value={row.fit} onChange={(event) => update({ fit: event.target.value as "cover" | "contain" })} className="field h-9 w-full py-0 text-[12.5px]">
                  <option value="cover">Fill banner (cover)</option>
                  <option value="contain">Show full image (contain)</option>
                </select>
              </label>
            </div>
            {row.image && (
              <div className="overflow-hidden rounded-xl border border-ink-100 bg-ink-50" style={{ height: `${Math.min(row.height, 260)}px` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URL */}
                <img src={row.image} alt="" className={cn("h-full w-full", row.fit === "contain" ? "object-contain" : "object-cover")} />
              </div>
            )}
          </div>
        );
      case "brands":
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
            </div>
            <AdminInput label="Description" value={row.description} onChange={(description) => update({ description })} />
            <CheckboxList
              options={brandOptions}
              selected={row.brandSlugs}
              onToggle={(value) => update({ brandSlugs: toggleIn(row.brandSlugs, value) })}
              emptyLabel="Nothing selected — the live row shows all brands."
              searchable
            />
          </div>
        );
    }
  };

  const addButtons: HomeRowType[] = ["hero", "why", "categories", "products", "banner", "brands"];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Homepage content</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Build the live homepage row by row. Use the arrows to reorder — the storefront shows exactly this order.
            Every change is staged here — press Save changes to publish it to the storefront.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            <Eye size={13} /> View live home
          </Link>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Reset homepage rows, pages, posts and content managers to the demo defaults?")) {
                discard();
                resetContent();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-500 transition hover:border-red-200 hover:text-red-600"
          >
            <RotateCcw size={13} /> Reset
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!dirty}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(0,38,175,0.9)] transition hover:from-brand-800 hover:to-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {savedTick ? <Check size={13} /> : <Save size={13} />}
            {savedTick ? "Saved" : "Save changes"}
          </button>
        </div>
      </div>

      <AdminCard title="Homepage rows" description={`${rows.length} rows · ${rows.filter((row) => row.visible).length} visible`}>
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-12 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((row, index) => (
              <div key={row.id} className={cn("rounded-xl border bg-white", row.visible ? "border-ink-100" : "border-dashed border-ink-200 bg-ink-50/50")}>
                <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-[12px] text-brand-700">
                    {rowIcon[row.type]}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenRow(openRow === row.id ? null : row.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span className="text-[13px] font-bold text-ink-900">{ROW_TYPE_LABELS[row.type]}</span>
                    <span className="min-w-0 truncate text-[10.5px] text-ink-400">{rowSummary(row)}</span>
                    {openRow === row.id ? <ChevronUp size={13} className="ml-auto text-ink-400" /> : <ChevronDown size={13} className="ml-auto text-ink-400" />}
                  </button>
                  <div className="flex items-center">
                    <button type="button" aria-label="Move row up" disabled={index === 0} onClick={() => moveRow(row.id, -1)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 disabled:opacity-30 disabled:hover:bg-transparent">
                      <ArrowUp size={13} />
                    </button>
                    <button type="button" aria-label="Move row down" disabled={index === rows.length - 1} onClick={() => moveRow(row.id, 1)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 disabled:opacity-30 disabled:hover:bg-transparent">
                      <ArrowDown size={13} />
                    </button>
                    <button type="button" aria-label={row.visible ? "Hide row" : "Show row"} onClick={() => toggleRow(row.id)} className={cn("grid h-7 w-7 place-items-center rounded-lg transition hover:bg-ink-100", row.visible ? "text-brand-600" : "text-ink-300")}>
                      {row.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete row"
                      onClick={() => {
                        if (window.confirm(`Delete the “${ROW_TYPE_LABELS[row.type]}” row?`)) deleteRow(row.id);
                      }}
                      className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                {openRow === row.id && <div className="border-t border-ink-100 bg-ink-50/30 p-3">{editor(row)}</div>}
              </div>
            ))}
            {rows.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 p-6 text-center text-[12px] text-ink-500">
                The homepage is empty. Add your first row below.
              </p>
            )}
          </div>
        )}

        <div className="mt-4 border-t border-ink-100 pt-3">
          <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-400">Add a row</p>
          <div className="flex flex-wrap gap-1.5">
            {addButtons.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => addRow(type)}
                className="inline-flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                <Plus size={12} /> {ROW_TYPE_LABELS[type]}
              </button>
            ))}
          </div>
        </div>
      </AdminCard>

      <div className="flex items-start gap-2 rounded-xl border border-ink-100 bg-white px-3.5 py-3 text-[10.5px] leading-relaxed text-ink-500">
        <LayoutTemplate size={14} className="mt-0.5 shrink-0 text-ink-400" />
        Hidden rows are skipped on the storefront but keep their settings. Hero side cards appear to the right of the
        hero slider on desktop. Upload any banner size — the admin preview uses “show full image” and the live slide
        follows the image-fit setting.
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-ink-200 bg-white/95 shadow-[0_-12px_30px_-18px_rgba(11,18,36,0.4)] backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 lg:px-6 2xl:px-8">
            <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink-700">
              <span className="h-2 w-2 rounded-full bg-flame-500" />
              Unsaved homepage changes are staged
            </span>
            <span className="hidden text-[11px] text-ink-400 sm:inline">Nothing goes live until you save.</span>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={discard}
                className="flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 py-2 text-[12px] font-semibold text-ink-700 transition hover:border-red-200 hover:text-red-600"
              >
                <Undo2 size={13} />
                Discard
              </button>
              <button
                type="button"
                onClick={save}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-4 py-2 text-[12px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(0,38,175,0.9)] transition hover:from-brand-800 hover:to-brand-700"
              >
                <Save size={13} />
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
