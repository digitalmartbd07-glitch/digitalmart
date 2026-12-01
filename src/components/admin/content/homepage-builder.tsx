"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  ImageIcon,
  LayoutTemplate,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { useContent } from "@/components/content-provider";
import { uploadImageFile, uploadMediaFile } from "@/lib/image";
import {
  BANNER_WIDTHS,
  CATEGORY_DEVICE_OPTIONS,
  DEFAULT_TITLE_FONT_SIZE,
  HOME_DEVICE_OPTIONS,
  MAX_TITLE_FONT_SIZE,
  MIN_TITLE_FONT_SIZE,
  PRODUCT_MODE_LABELS,
  ROW_TYPE_LABELS,
  WHY_ANIMATION_OPTIONS,
  WHY_ICON_OPTIONS,
  clampTitleFontSize,
  contentId,
  createHomeRow,
  type BannerWidth,
  type BuilderItem,
  type CategoryDevice,
  type HeadingStyle,
  type HeroSlideContent,
  type HomeDevice,
  type HomeRow,
  type HomeRowType,
  type ProductRowMode,
  type SideCard,
  type WhyAnimation,
  type WhyIconKey,
  type WhyItem,
} from "@/lib/content";
import { brands, categories, products } from "@/lib/data";
import { HOME_LAYOUTS, buildLayoutRows, type HomeLayout } from "@/lib/home-layouts";
import { useCatalog } from "@/components/catalog-provider";
import { AdminCard, AdminInput } from "../ui";
import { cn } from "@/lib/utils";

const rowIcon: Record<HomeRowType, string> = {
  hero: "▣",
  why: "✓",
  categories: "▤",
  products: "◫",
  banner: "▭",
  promo: "◧",
  slider: "⇆",
  builders: "▦",
  brands: "◈",
};

function rowSummary(row: HomeRow) {
  switch (row.type) {
    case "hero":
      return `${row.slides.length} slides · ${row.sideCards.length} side cards${row.slideWidth ? ` · slider ${row.slideWidth}` : ""}`;
    case "why":
      return `${row.items.length} benefits · ${row.title || "Untitled"}`;
    case "categories":
      return row.categorySlugs.length ? `${row.categorySlugs.length} selected categories` : "All categories";
    case "products":
      return `${PRODUCT_MODE_LABELS[row.mode]} · ${row.mode === "custom" ? `${row.productIds.length} picked` : `max ${row.limit}`}`;
    case "banner":
      return row.image ? row.caption || row.link : "No image yet";
    case "promo":
      return `${row.layout === "split" ? "Half image + product info" : "Full-width banner"} · ${row.title || "Untitled"}`;
    case "slider":
      return row.source === "category"
        ? `Category · ${row.categorySlug || "All"} · max ${row.limit}`
        : `${row.productIds.length} picked · max ${row.limit}`;
    case "builders":
      return `${row.items.length} build cards · ${row.title || "Untitled"}`;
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

const headingAligns = ["left", "center", "right"] as const;
const headingAlignIcons = { left: AlignLeft, center: AlignCenter, right: AlignRight };

function TitleSizeInput({
  value,
  onChange,
}: {
  value?: number;
  onChange: (fontSize: number) => void;
}) {
  const [draft, setDraft] = useState(String(value ?? DEFAULT_TITLE_FONT_SIZE));

  useEffect(() => {
    setDraft(String(value ?? DEFAULT_TITLE_FONT_SIZE));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft.replace(/[^\d]/g, ""));
    const next = clampTitleFontSize(parsed || DEFAULT_TITLE_FONT_SIZE);
    onChange(next);
    setDraft(String(next));
  };

  return (
    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-600">
      Size
      <input
        type="number"
        min={MIN_TITLE_FONT_SIZE}
        max={MAX_TITLE_FONT_SIZE}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
        aria-label="Title font size in pixels"
        className="field h-7 w-16 py-0 text-[11px]"
      />
      px
    </label>
  );
}

function ProductPicker({
  options,
  value,
  onChange,
  emptyLabel,
}: {
  options: { value: string; label: string; sub?: string }[];
  value: string;
  onChange: (value: string) => void;
  emptyLabel: string;
}) {
  const [query, setQuery] = useState("");
  const groupName = useMemo(() => contentId("promo-pick"), []);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q
      ? options.filter((option) => option.label.toLowerCase().includes(q) || (option.sub ?? "").toLowerCase().includes(q))
      : options
    ).slice(0, 80);
  }, [options, query]);

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search products…"
          className="field h-8 min-w-0 flex-1 py-0 text-[12px]"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="shrink-0 text-[10.5px] font-bold text-ink-400 transition hover:text-red-600"
          >
            Clear
          </button>
        )}
      </div>
      <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-ink-100 bg-white p-2">
        <label
          className={cn(
            "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] transition",
            !value ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-50"
          )}
        >
          <input
            type="radio"
            name={groupName}
            checked={!value}
            onChange={() => onChange("")}
            className="h-3.5 w-3.5"
          />
          <span className="min-w-0 flex-1 truncate font-semibold">{emptyLabel}</span>
        </label>
        {filtered.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] transition",
                checked ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-50"
              )}
            >
              <input
                type="radio"
                name={groupName}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="h-3.5 w-3.5"
              />
              <span className="min-w-0 flex-1 truncate font-semibold">{option.label}</span>
              {option.sub && <span className="shrink-0 text-[10px] text-ink-400">{option.sub}</span>}
            </label>
          );
        })}
        {filtered.length === 0 && <p className="px-2 py-3 text-[11.5px] text-ink-400">No matches.</p>}
      </div>
    </div>
  );
}

function HeadingStyleControls({
  heading,
  onChange,
}: {
  heading?: HeadingStyle;
  onChange: (next: HeadingStyle) => void;
}) {
  const align = heading?.align ?? "left";
  const color = heading?.color?.trim() ?? "";
  const pickerValue = /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#1c2b36";

  return (
    <div className="rounded-xl border border-ink-100 bg-white px-2.5 py-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Title style</span>
        <div className="flex overflow-hidden rounded-lg border border-ink-200" role="group" aria-label="Title alignment">
          {headingAligns.map((value) => {
            const Icon = headingAlignIcons[value];
            const active = align === value;
            return (
              <button
                key={value}
                type="button"
                aria-label={`Align title ${value}`}
                aria-pressed={active}
                onClick={() => onChange({ ...heading, align: value })}
                className={cn(
                  "grid h-7 w-8 place-items-center transition",
                  active ? "bg-brand-600 text-white" : "bg-white text-ink-400 hover:bg-ink-50 hover:text-ink-700"
                )}
              >
                <Icon size={13} />
              </button>
            );
          })}
        </div>
        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-ink-600">
          <input
            type="checkbox"
            checked={Boolean(heading?.underline)}
            onChange={(event) => onChange({ ...heading, underline: event.target.checked })}
            className="h-3.5 w-3.5 accent-brand-600"
          />
          Underline
        </label>
        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-600">
          Colour
          <input
            type="color"
            value={pickerValue}
            onChange={(event) => onChange({ ...heading, color: event.target.value })}
            className="h-7 w-9 cursor-pointer rounded-md border border-ink-200 bg-white p-0.5"
          />
        </label>
        <input
          value={color}
          onChange={(event) => onChange({ ...heading, color: event.target.value })}
          placeholder="Theme colour"
          aria-label="Title colour hex"
          className="field h-7 w-24 py-0 text-[11px]"
        />
        <TitleSizeInput
          value={heading?.fontSize}
          onChange={(fontSize) => onChange({ ...heading, fontSize })}
        />
        {color && (
          <button
            type="button"
            onClick={() => onChange({ ...heading, color: "" })}
            className="text-[10.5px] font-bold text-ink-400 transition hover:text-red-600"
          >
            Reset
          </button>
        )}
      </div>
      <p className="mt-1 text-[10px] text-ink-400">
        Applies to the title text and underline. Any size from {MIN_TITLE_FONT_SIZE}px to {MAX_TITLE_FONT_SIZE}px,
        applied exactly on phone, tablet and desktop; leave the colour empty for the theme default.
      </p>
    </div>
  );
}

function MediaInput({
  label,
  value,
  onChange,
  onVideoDetected,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onVideoDetected?: () => void;
  hint?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  return (
    <div>
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <div className="flex items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <ImageIcon size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="https://… or upload an image / video"
            className="field h-9 w-full min-w-0 py-0 pl-8 text-[12px]"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
          {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} Upload
          <input
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setUploading(true);
              setError("");
              void uploadMediaFile(file)
                .then((url) => {
                  onChange(url);
                  if (file.type.startsWith("video/")) onVideoDetected?.();
                })
                .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Upload failed"))
                .finally(() => setUploading(false));
            }}
          />
        </label>
      </div>
      {error && <span className="mt-1 block text-[10.5px] font-semibold text-red-600">{error}</span>}
      {hint && <span className="mt-1 block text-[10.5px] text-ink-400">{hint}</span>}
    </div>
  );
}

function WidthChips({
  label,
  value,
  onChange,
  defaultLabel = "Default",
  hint,
}: {
  label: string;
  value?: BannerWidth;
  onChange: (value: BannerWidth | undefined) => void;
  defaultLabel?: string;
  hint?: string;
}) {
  return (
    <div>
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className={cn(
            "rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition",
            !value
              ? "border-[#ef4a23] bg-[#fff4ed] text-[#bd330b]"
              : "border-ink-200 bg-white text-ink-600 hover:border-[#fda674]"
          )}
        >
          {defaultLabel}
        </button>
        {BANNER_WIDTHS.map((width) => (
          <button
            key={width}
            type="button"
            onClick={() => onChange(width)}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition",
              value === width
                ? "border-[#ef4a23] bg-[#fff4ed] text-[#bd330b]"
                : "border-ink-200 bg-white text-ink-600 hover:border-[#fda674]"
            )}
          >
            {width}
          </button>
        ))}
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

  const duplicateSlide = (id: string) => {
    const index = row.slides.findIndex((slide) => slide.id === id);
    if (index < 0) return;
    const copy: HeroSlideContent = { ...row.slides[index], id: contentId("slide") };
    const slides = [...row.slides];
    slides.splice(index + 1, 0, copy);
    update({ slides });
    setOpenSlide(copy.id);
  };

  const duplicateCard = (id: string) => {
    const index = row.sideCards.findIndex((card) => card.id === id);
    if (index < 0) return;
    const copy: SideCard = { ...row.sideCards[index], id: contentId("side") };
    const sideCards = [...row.sideCards];
    sideCards.splice(index + 1, 0, copy);
    update({ sideCards });
  };

  return (
    <div className="space-y-4">
      <WidthChips
        label="Slider width"
        value={row.slideWidth}
        onChange={(slideWidth) => update({ slideWidth })}
        defaultLabel="Classic (slider + side column)"
        hint="1/1 gives the slider the full row and moves the side cards below it. Other ratios set the slider share of the row — side cards fill the rest."
      />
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
                  <button type="button" aria-label="Duplicate slide" onClick={() => duplicateSlide(slide.id)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100" title="Duplicate slide">
                    <Copy size={13} />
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
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
                      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                        Image opacity · {slide.imageOpacity ?? 100}%
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={slide.imageOpacity ?? 100}
                        onChange={(event) => patchSlide(slide.id, { imageOpacity: Number(event.target.value) })}
                        aria-label="Banner image opacity"
                        className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-brand-600"
                      />
                      <span className="mt-1 block text-[10px] text-ink-400">100% shows the image fully; lower dims it behind the text.</span>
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
                        style={{ opacity: (slide.imageOpacity ?? 100) / 100 }}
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
                aria-label="Duplicate side card"
                onClick={() => duplicateCard(card.id)}
                className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100"
                title="Duplicate card"
              >
                <Copy size={13} />
              </button>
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
            <div className="mt-2">
              <WidthChips
                label="Card width"
                value={card.width}
                onChange={(width) => patchCard(card.id, { width })}
                defaultLabel="Auto"
                hint="Auto shares the side column equally. A ratio fixes this card's width and moves the other cards below."
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LayoutPreview({ layout }: { layout: HomeLayout }) {
  return (
    <div className="space-y-1 rounded-lg bg-ink-50 p-2" aria-hidden>
      {layout.rows.slice(0, 9).map((spec, index) => {
        switch (spec.type) {
          case "hero": {
            const full = spec.tweak?.slideWidth === "1/1";
            return (
              <div key={index} className="flex gap-1">
                <div className={cn("h-8 rounded bg-brand-600/75", full ? "w-full" : "flex-[3]")} />
                {!full && (
                  <div className="flex flex-[1] flex-col gap-1">
                    <div className="h-[14px] rounded bg-brand-300/80" />
                    <div className="h-[14px] rounded bg-brand-300/80" />
                  </div>
                )}
              </div>
            );
          }
          case "why":
            return (
              <div key={index} className="flex gap-1">
                {[0, 1, 2, 3].map((tile) => (
                  <div key={tile} className="h-2.5 flex-1 rounded-sm bg-ink-200" />
                ))}
              </div>
            );
          case "categories":
            return (
              <div key={index} className="grid grid-cols-4 gap-1">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((tile) => (
                  <div key={tile} className="h-2.5 rounded-sm bg-amber-200/90" />
                ))}
              </div>
            );
          case "products":
            return (
              <div key={index} className="grid grid-cols-3 gap-1">
                {[0, 1, 2, 3, 4, 5].map((tile) => (
                  <div key={tile} className="h-3.5 rounded-sm bg-ink-300/70" />
                ))}
              </div>
            );
          case "banner":
            return <div key={index} className="h-4 rounded bg-emerald-300/70" />;
          case "promo": {
            const split = spec.tweak?.layout === "split";
            return (
              <div key={index} className="grid grid-cols-2 gap-1">
                <div className={cn("h-7 rounded bg-emerald-300/80", !split && "col-span-2")} />
                {split && <div className="h-7 rounded-sm bg-ink-200" />}
              </div>
            );
          }
          case "slider":
            return (
              <div key={index} className="flex gap-1 overflow-hidden">
                {[0, 1, 2, 3, 4].map((tile) => (
                  <div key={tile} className="h-4 w-8 shrink-0 rounded-sm bg-sky-200" />
                ))}
              </div>
            );
          case "builders":
            return (
              <div key={index} className="grid grid-cols-3 gap-1">
                {[0, 1, 2].map((tile) => (
                  <div key={tile} className="h-4 rounded-sm bg-brand-200/90" />
                ))}
              </div>
            );
          case "brands":
            return (
              <div key={index} className="flex gap-1">
                {[0, 1, 2, 3, 4].map((tile) => (
                  <div key={tile} className="h-2 flex-1 rounded-full bg-ink-200" />
                ))}
              </div>
            );
        }
      })}
    </div>
  );
}

function LayoutGallery({
  onClose,
  onApply,
}: {
  onClose: () => void;
  onApply: (layout: HomeLayout) => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-ink-950/50 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Homepage design gallery"
    >
      <div className="my-6 w-full max-w-6xl rounded-2xl border border-ink-100 bg-white shadow-2xl">
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Design gallery</p>
            <h2 className="font-display text-[18px] font-extrabold text-ink-900">{HOME_LAYOUTS.length} homepage layouts</h2>
            <p className="mt-0.5 max-w-2xl text-[11.5px] leading-relaxed text-ink-500">
              Applying a layout only stages it — press Save changes to publish. Discard restores the previous rows.
              Content you have already written is kept wherever the layout uses the same row type.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100"
          >
            <X size={16} />
          </button>
        </div>
        <div className="grid max-h-[72vh] gap-3 overflow-y-auto p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {HOME_LAYOUTS.map((layout) => (
            <div key={layout.id} className="flex flex-col rounded-xl border border-ink-100 p-3 transition hover:border-brand-300">
              <LayoutPreview layout={layout} />
              <div className="mt-2 flex items-center gap-2">
                <p className="text-[12px] font-bold text-ink-900">{layout.name}</p>
                <span className="ml-auto shrink-0 rounded-md bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-700">
                  {layout.tag}
                </span>
              </div>
              <p className="mt-1 flex-1 text-[10.5px] leading-relaxed text-ink-500">{layout.notes}</p>
              <button
                type="button"
                onClick={() => onApply(layout)}
                className="mt-2 rounded-lg bg-brand-700 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-brand-800"
              >
                Use this layout
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomepageBuilder() {
  const { mounted, rows: savedRows, replaceRows, resetContent } = useContent();
  const { brands: catalogBrands, categories: catalogCategories, products: catalogProducts } = useCatalog();
  const [draftRows, setDraftRows] = useState<HomeRow[] | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [savedTick, setSavedTick] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [appliedLayout, setAppliedLayout] = useState<string | null>(null);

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

  const toggleDevice = (id: string, device: HomeDevice) =>
    editRows((list) =>
      list.map((row) => {
        if (row.id !== id) return row;
        const devices = { ...(row.devices ?? {}) };
        devices[device] = devices[device] === false;
        return { ...row, devices } as HomeRow;
      })
    );

  const deleteRow = (id: string) => editRows((list) => list.filter((row) => row.id !== id));

  const duplicateRow = (id: string) => {
    const source = rows.find((row) => row.id === id);
    if (!source) return;
    const next = { ...structuredClone(source), id: contentId("row") } as HomeRow;
    if (next.type === "hero") {
      next.slides = next.slides.map((slide) => ({ ...slide, id: contentId("slide") }));
      next.sideCards = next.sideCards.map((card) => ({ ...card, id: contentId("side") }));
    } else if (next.type === "why") {
      next.items = next.items.map((item) => ({ ...item, id: contentId("why") }));
    } else if (next.type === "builders") {
      next.items = next.items.map((item) => ({ ...item, id: contentId("build") }));
    }
    editRows((list) => {
      const index = list.findIndex((row) => row.id === id);
      const copy = [...list];
      copy.splice(index + 1, 0, next);
      return copy;
    });
    setOpenRow(next.id);
  };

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

  const discard = () => {
    setDraftRows(null);
    setAppliedLayout(null);
  };

  const applyLayout = (layout: HomeLayout) => {
    setDraftRows(buildLayoutRows(layout, rows));
    setOpenRow(null);
    setGalleryOpen(false);
    setAppliedLayout(layout.name);
  };

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const categoryOptions =
    catalogCategories.length > 0
      ? catalogCategories
          .filter((category) => category.visible)
          .map((category) => {
            const parent = category.parentId
              ? catalogCategories.find((item) => item.id === category.parentId)
              : null;
            return {
              value: category.slug,
              label: category.name,
              sub: parent?.name ?? `${catalogCategories.filter((item) => item.parentId === category.id).length} subcategories`,
            };
          })
      : categories.flatMap((category) => [
          { value: category.slug, label: category.name, sub: `${category.subcategories.length} subcategories` },
          ...category.subcategories.map((sub) => ({ value: sub.slug, label: sub.name, sub: category.name })),
        ]);
  const brandOptions = (catalogBrands.length > 0 ? catalogBrands : brands).map((brand) => ({
    value: brand.slug,
    label: brand.name,
    sub: brand.origin,
  }));
  const allProductOptions = useMemo(() => {
    const source = catalogProducts.length > 0 ? catalogProducts : products;
    return source.map((product) => ({ value: product.id, label: product.name, sub: product.sku }));
  }, [catalogProducts]);
  const productOptions = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return allProductOptions
      .filter((product) => !q || product.label.toLowerCase().includes(q) || (product.sub ?? "").toLowerCase().includes(q))
      .slice(0, 60);
  }, [allProductOptions, pickerQuery]);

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
            <HeadingStyleControls
              heading={{
                align: row.heading?.align ?? row.align ?? "left",
                color: row.heading?.color,
                underline: row.heading?.underline,
                fontSize: row.heading?.fontSize,
              }}
              onChange={(heading) => update({ heading })}
            />
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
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
      case "categories": {
        const MAX_TILES = 16;
        const labelFor = (slug: string) => categoryOptions.find((option) => option.value === slug)?.label ?? slug;
        const devicesFor = (slug: string): CategoryDevice[] =>
          row.categoryDevices?.[slug] ?? CATEGORY_DEVICE_OPTIONS.map((option) => option.value);
        const moveSelected = (slug: string, direction: -1 | 1) => {
          const index = row.categorySlugs.indexOf(slug);
          const target = index + direction;
          if (index < 0 || target < 0 || target >= row.categorySlugs.length) return;
          const next = [...row.categorySlugs];
          [next[index], next[target]] = [next[target], next[index]];
          update({ categorySlugs: next });
        };
        const removeSelected = (slug: string) => {
          const nextDevices = { ...(row.categoryDevices ?? {}) };
          delete nextDevices[slug];
          update({ categorySlugs: row.categorySlugs.filter((item) => item !== slug), categoryDevices: nextDevices });
        };
        const toggleDevice = (slug: string, device: CategoryDevice) => {
          const current = devicesFor(slug);
          if (current.includes(device) && current.length === 1) return;
          const next = current.includes(device) ? current.filter((item) => item !== device) : [...current, device];
          const ordered = CATEGORY_DEVICE_OPTIONS.filter((option) => next.includes(option.value)).map((option) => option.value);
          update({ categoryDevices: { ...(row.categoryDevices ?? {}), [slug]: ordered } });
        };
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
            </div>
            <AdminInput label="Description" value={row.description} onChange={(description) => update({ description })} />
            <HeadingStyleControls
              heading={{ align: "center", ...row.heading }}
              onChange={(heading) => update({ heading })}
            />
            <div className="rounded-xl border border-ink-100 bg-white p-2">
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Display order ({row.categorySlugs.length}/{MAX_TILES})
                </span>
                {row.categorySlugs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => update({ categorySlugs: [], categoryDevices: {} })}
                    className="text-[10.5px] font-bold text-ink-400 transition hover:text-red-600"
                  >
                    Clear all
                  </button>
                )}
              </div>
              {row.categorySlugs.length === 0 ? (
                <p className="px-1 pb-1 text-[11.5px] text-ink-400">
                  Empty — the live row shows every main category. Tick the ones you want below.
                </p>
              ) : (
                <div className="space-y-1">
                  {row.categorySlugs.map((slug, index) => {
                    const devices = devicesFor(slug);
                    return (
                      <div key={slug} className="rounded-lg bg-ink-50 px-2 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="w-4 shrink-0 text-[10px] font-bold text-ink-400">{index + 1}</span>
                          <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink-800">{labelFor(slug)}</span>
                          <button type="button" aria-label="Move category earlier" disabled={index === 0} onClick={() => moveSelected(slug, -1)} className="grid h-6 w-6 place-items-center rounded-md text-ink-400 transition hover:bg-white hover:text-brand-700 disabled:opacity-30">
                            <ArrowUp size={12} />
                          </button>
                          <button type="button" aria-label="Move category later" disabled={index === row.categorySlugs.length - 1} onClick={() => moveSelected(slug, 1)} className="grid h-6 w-6 place-items-center rounded-md text-ink-400 transition hover:bg-white hover:text-brand-700 disabled:opacity-30">
                            <ArrowDown size={12} />
                          </button>
                          <button type="button" aria-label="Remove category" onClick={() => removeSelected(slug)} className="grid h-6 w-6 place-items-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600">
                            <X size={12} />
                          </button>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1 pl-5">
                          <span className="mr-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-ink-400">Show on</span>
                          {CATEGORY_DEVICE_OPTIONS.map((option) => {
                            const active = devices.includes(option.value);
                            return (
                              <button
                                key={option.value}
                                type="button"
                                aria-pressed={active}
                                aria-label={`${active ? "Hide" : "Show"} ${labelFor(slug)} on ${option.label}`}
                                onClick={() => toggleDevice(slug, option.value)}
                                className={cn(
                                  "rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] transition",
                                  active
                                    ? "border-brand-200 bg-brand-50 text-brand-700"
                                    : "border-ink-200 bg-white text-ink-400 hover:border-ink-300 hover:text-ink-600"
                                )}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <CheckboxList
              options={categoryOptions}
              selected={row.categorySlugs}
              searchable
              onToggle={(value) => {
                const exists = row.categorySlugs.includes(value);
                if (!exists && row.categorySlugs.length >= MAX_TILES) return;
                update({ categorySlugs: toggleIn(row.categorySlugs, value) });
              }}
              emptyLabel="Nothing selected — the live row shows every main category."
            />
            <p className="rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
              Up to 16 categories — 8 per row on desktop (two full rows). Only the categories ticked here appear in
              Featured Category; untick a view (Desktop / Notebook / Tablet / Mobile) to hide that tile on that device.
            </p>
          </div>
        );
      }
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
            <HeadingStyleControls heading={row.heading} onChange={(heading) => update({ heading })} />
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
            <div className="grid gap-3 sm:grid-cols-3">
              <AdminInput label="Banner height (px)" value={String(row.height)} onChange={(value) => update({ height: Math.max(120, Number(value.replace(/[^\d]/g, "")) || 220) })} />
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Image fit</span>
                <select value={row.fit} onChange={(event) => update({ fit: event.target.value as "cover" | "contain" })} className="field h-9 w-full py-0 text-[12.5px]">
                  <option value="cover">Fill banner (cover)</option>
                  <option value="contain">Show full image (contain)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Image opacity · {row.imageOpacity ?? 100}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={row.imageOpacity ?? 100}
                  onChange={(event) => update({ imageOpacity: Number(event.target.value) })}
                  aria-label="Banner row image opacity"
                  className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-brand-600"
                />
                <span className="mt-1 block text-[10px] text-ink-400">100% shows the image fully; lower dims it behind the text.</span>
              </label>
            </div>
            {row.image && (
              <div className="overflow-hidden rounded-xl border border-ink-100 bg-ink-50" style={{ height: `${Math.min(row.height, 260)}px` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URL */}
                <img
                  src={row.image}
                  alt=""
                  style={{
                    opacity: (row.imageOpacity ?? 100) < 100 ? Math.max(0, row.imageOpacity ?? 100) / 100 : undefined,
                  }}
                  className={cn("h-full w-full", row.fit === "contain" ? "object-contain" : "object-cover")}
                />
              </div>
            )}
          </div>
        );
      case "promo":
        return (
          <div className="space-y-3">
            <div>
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Layout</span>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    { value: "full", label: "Full-width banner image", hint: "One wide photo with the headline laid over it." },
                    {
                      value: "split",
                      label: "Half image + half product info",
                      hint: "Product photo on one side, live price, rating and specs on the other.",
                    },
                  ] as const
                ).map((option) => {
                  const active = row.layout === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => update({ layout: option.value })}
                      aria-pressed={active}
                      className={cn(
                        "rounded-xl border p-2.5 text-left transition",
                        active ? "border-[#ef4a23] bg-[#fff4ed]" : "border-ink-200 bg-white hover:border-brand-300"
                      )}
                    >
                      <span className={cn("flex items-center gap-1.5 text-[12px] font-bold", active ? "text-[#bd330b]" : "text-ink-800")}>
                        {active ? <Check size={13} /> : <ImageIcon size={13} />} {option.label}
                      </span>
                      <span className="mt-0.5 block text-[10.5px] leading-relaxed text-ink-500">{option.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
              <AdminInput label="Description" value={row.description} onChange={(description) => update({ description })} />
              <AdminInput label="Button text" value={row.cta} onChange={(cta) => update({ cta })} placeholder="Shop now" />
              <AdminInput label="Link" value={row.href} onChange={(href) => update({ href })} placeholder="/products" />
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Text theme</span>
                <select
                  value={row.theme}
                  onChange={(event) => update({ theme: event.target.value as "dark" | "light" })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  <option value="dark">Light text on dark overlay</option>
                  <option value="light">Dark text on light overlay</option>
                </select>
              </label>
            </div>
            <ImageInput
              label={row.layout === "split" ? "Image (optional)" : "Banner image"}
              value={row.image}
              onChange={(image) => update({ image })}
              hint={
                row.layout === "split"
                  ? "Leave empty to use the featured product's photo. Wide photos work best."
                  : "Upload a wide photo — a full-width banner looks best at 1600px or wider."
              }
            />
            {row.layout === "split" && (
              <div>
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Featured product · powers the info panel
                </span>
                <ProductPicker
                  options={allProductOptions}
                  value={row.productId}
                  onChange={(productId) => update({ productId })}
                  emptyLabel="No product — text only"
                />
                <p className="mt-1 text-[10px] text-ink-400">
                  Price, rating, stock and the product photo come straight from the catalog; title and description stay
                  as you typed them above.
                </p>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Headline size · {row.fontSize}px ({MIN_TITLE_FONT_SIZE}–{MAX_TITLE_FONT_SIZE})
                </span>
                <input
                  type="range"
                  min={MIN_TITLE_FONT_SIZE}
                  max={MAX_TITLE_FONT_SIZE}
                  step={1}
                  value={row.fontSize}
                  onChange={(event) => update({ fontSize: clampTitleFontSize(Number(event.target.value)) })}
                  aria-label="Promo headline size"
                  className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-brand-600"
                />
                <span className="mt-1 block text-[10px] text-ink-400">
                  Applied exactly on phone, tablet and desktop.
                </span>
              </label>
              {row.layout === "full" && (
                <AdminInput
                  label="Banner height (px)"
                  value={String(row.height)}
                  onChange={(value) => update({ height: Math.max(220, Number(value.replace(/[^\d]/g, "")) || 360) })}
                />
              )}
            </div>
            {row.layout === "full" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                    Image opacity · {row.imageOpacity ?? 100}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={row.imageOpacity ?? 100}
                    onChange={(event) => update({ imageOpacity: Number(event.target.value) })}
                    aria-label="Promo banner image opacity"
                    className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-brand-600"
                  />
                </label>
                {row.image && (
                  <div className="relative h-24 overflow-hidden rounded-xl border border-ink-100 bg-ink-900">
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URL */}
                    <img
                      src={row.image}
                      alt=""
                      style={{ opacity: (row.imageOpacity ?? 100) < 100 ? Math.max(0, row.imageOpacity ?? 100) / 100 : undefined }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}
            <p className="rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
              Full width: one image across the homepage with the text over it. Half & half: the photo sits beside a
              product panel with the live price, rating, stock and Add to cart button.
            </p>
          </div>
        );
      case "slider":
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
              <AdminInput label="Description" value={row.description} onChange={(description) => update({ description })} />
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Slider source</span>
                <select
                  value={row.source}
                  onChange={(event) => update({ source: event.target.value as "category" | "custom" })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  <option value="category">Whole category</option>
                  <option value="custom">Pick products myself</option>
                </select>
              </label>
              <AdminInput
                label="How many products"
                value={String(row.limit)}
                onChange={(value) => update({ limit: Math.max(1, Number(value.replace(/[^\d]/g, "")) || 10) })}
              />
              <AdminInput label="View-all link" value={row.href} onChange={(href) => update({ href })} />
              <AdminInput label="View-all label" value={row.linkLabel} onChange={(linkLabel) => update({ linkLabel })} />
            </div>
            <HeadingStyleControls heading={row.heading} onChange={(heading) => update({ heading })} />
            {row.source === "category" ? (
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Category</span>
                <select
                  value={row.categorySlug}
                  onChange={(event) => update({ categorySlug: event.target.value })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                >
                  <option value="">All products</option>
                  {categoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                      {option.sub ? ` — ${option.sub}` : ""}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[10.5px] text-ink-400">
                  New products added to the catalog under this category appear in the slider automatically.
                </span>
              </label>
            ) : (
              <div>
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Picked products ({row.productIds.length})
                </span>
                <CheckboxList
                  options={allProductOptions}
                  selected={row.productIds}
                  searchable
                  onToggle={(value) => update({ productIds: toggleIn(row.productIds, value) })}
                  emptyLabel="Nothing picked yet — tick the products you want in the slider."
                />
              </div>
            )}
            <p className="rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
              A horizontally scrolling row of product cards with arrows on desktop. Admin order is kept: use the
              category feed or hand-pick exactly which products show, and how many.
            </p>
          </div>
        );
      case "builders": {
        const patchItem = (id: string, patch: Partial<BuilderItem>) =>
          update({ items: row.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
        const addItem = () => {
          const item: BuilderItem = {
            id: contentId("build"),
            title: "New build card",
            text: "",
            mediaType: "image",
            media: "",
            poster: "",
            cta: "Explore",
            href: "/builder",
            tags: [],
            mediaOpacity: 100,
          };
          update({ items: [...row.items, item] });
        };
        const duplicateItem = (id: string) => {
          const index = row.items.findIndex((item) => item.id === id);
          if (index < 0) return;
          const items = [...row.items];
          items.splice(index + 1, 0, { ...row.items[index], id: contentId("build") });
          update({ items });
        };
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
            </div>
            <AdminInput label="Description" value={row.description} onChange={(description) => update({ description })} />
            <HeadingStyleControls heading={row.heading} onChange={(heading) => update({ heading })} />
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Build cards ({row.items.length})
              </span>
              <button type="button" onClick={addItem} className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2.5 py-1.5 text-[11px] font-bold text-ink-700 hover:border-brand-300 hover:text-brand-700">
                <Plus size={12} /> Add card
              </button>
            </div>
            <div className="space-y-2">
              {row.items.map((item, index) => (
                <div key={item.id} className="space-y-2 rounded-xl border border-ink-100 bg-ink-50/40 p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-ink-400">#{index + 1}</span>
                    <span className="flex-1 truncate text-[12px] font-bold text-ink-800">{item.title || "Untitled card"}</span>
                    <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-ink-400">{item.mediaType}</span>
                    <button type="button" aria-label="Duplicate build card" onClick={() => duplicateItem(item.id)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100" title="Duplicate">
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete build card"
                      onClick={() => update({ items: row.items.filter((entry) => entry.id !== item.id) })}
                      className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <AdminInput label="Title" value={item.title} onChange={(title) => patchItem(item.id, { title })} />
                    <AdminInput label="Text" value={item.text} onChange={(text) => patchItem(item.id, { text })} />
                    <AdminInput label="Button text" value={item.cta} onChange={(cta) => patchItem(item.id, { cta })} />
                    <AdminInput label="Link" value={item.href} onChange={(href) => patchItem(item.id, { href })} placeholder="/builder" />
                    <AdminInput
                      label="Tags (comma separated)"
                      value={item.tags.join(", ")}
                      onChange={(value) => patchItem(item.id, { tags: value.split(",").map((tag) => tag.trim()).filter(Boolean) })}
                    />
                    <label className="block">
                      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Media type</span>
                      <select
                        value={item.mediaType}
                        onChange={(event) => patchItem(item.id, { mediaType: event.target.value as BuilderItem["mediaType"] })}
                        className="field h-9 w-full py-0 text-[12.5px]"
                      >
                        <option value="image">Image</option>
                        <option value="video">Video</option>
                      </select>
                    </label>
                  </div>
                  <MediaInput
                    label={item.mediaType === "video" ? "Video file or link" : "Image file or link"}
                    value={item.media}
                    onChange={(media) => patchItem(item.id, { media })}
                    onVideoDetected={() => patchItem(item.id, { mediaType: "video" })}
                    hint="Upload from your desktop (video up to 100 MB) or paste a URL."
                  />
                  {item.mediaType === "video" && (
                    <MediaInput label="Poster image (optional)" value={item.poster} onChange={(poster) => patchItem(item.id, { poster })} />
                  )}
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                      Media opacity · {item.mediaOpacity ?? 100}%
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={item.mediaOpacity ?? 100}
                      onChange={(event) => patchItem(item.id, { mediaOpacity: Number(event.target.value) })}
                      aria-label="Build card media opacity"
                      className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-brand-600"
                    />
                    <span className="mt-1 block text-[10px] text-ink-400">Applies to this card&apos;s image or video.</span>
                  </label>
                  {item.media && (
                    <div className="overflow-hidden rounded-lg border border-ink-100 bg-ink-900">
                      {item.mediaType === "video" ? (
                        <video
                          src={item.media}
                          poster={item.poster || undefined}
                          style={{
                            opacity: (item.mediaOpacity ?? 100) < 100 ? Math.max(0, item.mediaOpacity ?? 100) / 100 : undefined,
                          }}
                          className="h-28 w-full object-cover"
                          muted
                          loop
                          playsInline
                          controls
                          preload="metadata"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URL
                        <img
                          src={item.media}
                          alt=""
                          style={{
                            opacity: (item.mediaOpacity ?? 100) < 100 ? Math.max(0, item.mediaOpacity ?? 100) / 100 : undefined,
                          }}
                          className="h-28 w-full object-cover"
                        />
                      )}
                    </div>
                  )}
                </div>
              ))}
              {row.items.length === 0 && (
                <p className="rounded-xl border border-dashed border-ink-200 p-4 text-center text-[11.5px] text-ink-400">
                  No build cards yet — add one to show it on the homepage.
                </p>
              )}
            </div>
          </div>
        );
      }
      case "brands":
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Eyebrow" value={row.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
              <AdminInput label="Title" value={row.title} onChange={(title) => update({ title })} />
            </div>
            <AdminInput label="Description" value={row.description} onChange={(description) => update({ description })} />
            <HeadingStyleControls heading={row.heading} onChange={(heading) => update({ heading })} />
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

  const addButtons: HomeRowType[] = ["hero", "why", "categories", "products", "banner", "promo", "slider", "builders", "brands"];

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
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-[11.5px] font-bold text-brand-700 transition hover:border-brand-300 hover:bg-brand-100"
          >
            <LayoutTemplate size={13} /> Design gallery
            <span className="rounded-md bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-brand-700">{HOME_LAYOUTS.length}</span>
          </button>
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

      <AdminCard
        title="Homepage rows"
        description={`${rows.length} rows · ${rows.filter((row) => row.visible).length} visible · ${rows.filter((row) =>
          HOME_DEVICE_OPTIONS.some((device) => row.devices?.[device.value] === false)
        ).length} device-limited`}
      >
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
                    <button type="button" aria-label="Duplicate row" onClick={() => duplicateRow(row.id)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100" title="Duplicate row">
                      <Copy size={13} />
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
                  <div className="flex w-full flex-wrap items-center gap-1">
                    <span className="mr-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-ink-400">Show on</span>
                    {HOME_DEVICE_OPTIONS.map((device) => {
                      const on = row.devices?.[device.value] !== false;
                      return (
                        <button
                          key={device.value}
                          type="button"
                          title={`${device.label} — ${device.hint}`}
                          aria-pressed={on}
                          onClick={() => toggleDevice(row.id, device.value)}
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[9.5px] font-semibold transition",
                            on
                              ? "border-brand-200 bg-brand-50 text-brand-700 hover:border-brand-300"
                              : "border-dashed border-ink-300 bg-white text-ink-300 hover:text-ink-500"
                          )}
                        >
                          {device.label}
                        </button>
                      );
                    })}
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
        Hidden rows are skipped on the storefront but keep their settings. Every row also has “Show on” chips —
        switch a device off to hide that whole section (text, images, video) on those screens: Desktop ≥1536px,
        Laptop 1280–1535px, Notebook 1024–1279px, Tablet 768–1023px, Phone &lt;768px. Hero side cards appear to the
        right of the hero slider on desktop. Upload any banner size — the admin preview uses “show full image” and
        the live slide follows the image-fit setting.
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

      {appliedLayout && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2.5 text-[12px] font-semibold text-emerald-700">
          <span>
            Layout “{appliedLayout}” is staged with your existing content. Edit any row, then press Save changes to
            publish it.
          </span>
          <button type="button" onClick={() => setAppliedLayout(null)} aria-label="Dismiss" className="text-emerald-500 hover:text-emerald-700">
            <X size={14} />
          </button>
        </div>
      )}

      {galleryOpen && <LayoutGallery onClose={() => setGalleryOpen(false)} onApply={applyLayout} />}
    </div>
  );
}
