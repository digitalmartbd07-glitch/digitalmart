"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Headset,
  Package,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { CategoryTiles } from "@/components/home/category-tiles";
import { BrandStrip } from "@/components/home/brand-strip";
import { ProductSection } from "@/components/home/product-section";
import { SectionHeading } from "@/components/section-heading";
import { useCatalog } from "@/components/catalog-provider";
import { useContent } from "@/components/content-provider";
import { newArrivals, products as storeProducts } from "@/lib/data";
import type { HomeRow, HeroSlideContent, SideCard } from "@/lib/content";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

type HeroRow = Extract<HomeRow, { type: "hero" }>;
type WhyRow = Extract<HomeRow, { type: "why" }>;
type CategoriesRow = Extract<HomeRow, { type: "categories" }>;
type ProductsRow = Extract<HomeRow, { type: "products" }>;
type BannerRow = Extract<HomeRow, { type: "banner" }>;
type BrandsRow = Extract<HomeRow, { type: "brands" }>;

const sideTones: Record<SideCard["tone"], { card: string; eyebrow: string }> = {
  brand: {
    card: "bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-900",
    eyebrow: "text-brand-200",
  },
  emerald: {
    card: "bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-950",
    eyebrow: "text-emerald-200",
  },
  amber: {
    card: "bg-gradient-to-br from-amber-500 via-orange-600 to-amber-900",
    eyebrow: "text-amber-100",
  },
};

function ContentImage({
  src,
  alt,
  fit,
  priority,
  sizes,
}: {
  src: string;
  alt: string;
  fit: "cover" | "contain";
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      unoptimized={!src.startsWith("/")}
      sizes={sizes ?? "100vw"}
      className={fit === "contain" ? "object-contain" : "object-cover"}
    />
  );
}

function HeroSlides({ slides }: { slides: HeroSlideContent[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const timer = setInterval(() => setActive((current) => (current + 1) % slides.length), 6500);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  if (slides.length === 0) return null;

  const index = active % slides.length;
  const current = slides[index];
  const dark = current.theme !== "light";
  const height = Math.max(220, current.height || 430);

  const go = (next: number) => setActive((next + slides.length) % slides.length);

  return (
    <section
      aria-label="Featured offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={cn(
        "relative overflow-hidden rounded-2xl transition-[height] duration-500",
        dark ? "bg-ink-900" : "bg-brand-50"
      )}
      style={{ height }}
    >
      {slides.map((slide, slideIndex) => {
        const slideDark = slide.theme !== "light";
        return (
          <div
            key={slide.id}
            aria-hidden={slideIndex !== index}
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              slideIndex === index ? "z-10 opacity-100" : "z-0 opacity-0"
            )}
          >
            <div
              className={cn(
                "absolute inset-0",
                slideDark
                  ? "bg-[radial-gradient(120%_120%_at_85%_10%,#123a8a_0%,#0a1630_45%,#070c18_100%)]"
                  : "bg-[radial-gradient(120%_120%_at_85%_15%,#dbe9ff_0%,#f3f7ff_50%,#eef4ff_100%)]"
              )}
            />
            {slide.image && (
              <ContentImage
                src={slide.image}
                alt=""
                fit={slide.fit === "contain" ? "contain" : "cover"}
                priority={slideIndex === 0}
              />
            )}
            <div
              className={cn(
                "absolute inset-0",
                slideDark
                  ? "bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/25"
                  : "bg-gradient-to-r from-white via-white/85 to-white/15"
              )}
            />
          </div>
        );
      })}

      <div className="relative z-20 flex h-full max-w-[620px] flex-col justify-center px-6 pb-16 pt-8 sm:px-9 lg:px-11">
        {current.eyebrow && (
          <span
            className={cn(
              "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em]",
              dark ? "bg-white/10 text-brand-200 ring-1 ring-white/15" : "bg-white text-brand-700 shadow-sm ring-1 ring-brand-100"
            )}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {current.eyebrow}
          </span>
        )}

        <h1
          className={cn(
            "mt-4 font-display text-[32px] font-extrabold leading-[1.05] tracking-tight sm:text-[42px] lg:text-[50px]",
            dark ? "text-white" : "text-ink-900"
          )}
        >
          {current.title}
          {current.highlight && (
            <span className="block bg-gradient-to-r from-brand-400 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
              {current.highlight}
            </span>
          )}
        </h1>

        {current.description && (
          <p
            className={cn(
              "mt-3 max-w-[420px] text-[12.5px] leading-relaxed sm:text-[13.5px]",
              dark ? "text-white/65" : "text-ink-500"
            )}
          >
            {current.description}
          </p>
        )}

        {(current.cta || current.secondaryCta) && (
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {current.cta && (
              <Link
                href={current.href || "/products"}
                className={cn(
                  "btn",
                  dark ? "bg-white text-ink-900 hover:bg-brand-50" : "bg-brand-600 text-white hover:bg-brand-700"
                )}
              >
                {current.cta} <ArrowRight size={15} />
              </Link>
            )}
            {current.secondaryCta && (
              <Link
                href={current.secondaryHref || "/products"}
                className={cn(
                  "btn border",
                  dark
                    ? "border-white/20 bg-white/5 text-white hover:bg-white/10"
                    : "border-ink-200 bg-white/80 text-ink-700 hover:border-brand-300"
                )}
              >
                {current.secondaryCta}
              </Link>
            )}
          </div>
        )}

        {current.accent && (
          <div
            className={cn(
              "mt-5 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold",
              dark ? "bg-amber-400/15 text-amber-300" : "bg-amber-100 text-amber-700"
            )}
          >
            <Ticket size={12} />
            {current.accent}
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <>
          <div className="absolute bottom-4 left-6 z-30 flex items-center gap-2 sm:left-9 lg:left-11">
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                onClick={() => go(slideIndex)}
                aria-label={`Go to slide ${slideIndex + 1}`}
                aria-current={slideIndex === index}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  slideIndex === index
                    ? cn("w-7", dark ? "bg-white" : "bg-ink-900")
                    : dark
                      ? "w-1.5 bg-white/40 hover:bg-white/70"
                      : "w-1.5 bg-ink-900/25 hover:bg-ink-900/50"
                )}
              />
            ))}
          </div>

          <div className="absolute bottom-4 right-4 z-30 hidden items-center gap-1.5 sm:flex">
            <button
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
              className={cn(
                "grid h-8 w-8 place-items-center rounded-full border backdrop-blur transition",
                dark
                  ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                  : "border-ink-900/10 bg-white/70 text-ink-800 hover:bg-white"
              )}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => go(index + 1)}
              aria-label="Next slide"
              className={cn(
                "grid h-8 w-8 place-items-center rounded-full border backdrop-blur transition",
                dark
                  ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                  : "border-ink-900/10 bg-white/70 text-ink-800 hover:bg-white"
              )}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function SideCards({ cards }: { cards: SideCard[] }) {
  if (cards.length === 0) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
      {cards.map((card) => {
        const tone = sideTones[card.tone] ?? sideTones.brand;
        return (
          <Link
            key={card.id}
            href={card.href || "/products"}
            className={cn(
              "group relative flex min-h-[130px] flex-col justify-between overflow-hidden rounded-2xl p-4 text-white sm:min-h-[170px] lg:min-h-0",
              tone.card
            )}
          >
            <span className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
            <span className="absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-cyan-400/20 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                {card.eyebrow && (
                  <p className={cn("text-[10px] font-bold uppercase tracking-[0.16em]", tone.eyebrow)}>{card.eyebrow}</p>
                )}
                <p className="mt-1 font-display text-[18px] font-extrabold leading-tight">{card.title}</p>
                {card.text && <p className="mt-1 text-[11px] text-white/65">{card.text}</p>}
              </div>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/20">
                <Ticket size={17} />
              </span>
            </div>
            {card.cta && (
              <span className="relative mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold">
                {card.cta}
                <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

function HeroBlock({ row }: { row: HeroRow }) {
  if (row.slides.length === 0) return null;

  if (row.sideCards.length === 0) {
    return <HeroSlides slides={row.slides} />;
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_286px]">
      <HeroSlides slides={row.slides} />
      <SideCards cards={row.sideCards} />
    </div>
  );
}

const WHY_ICONS: Record<string, LucideIcon> = {
  truck: Truck,
  shield: ShieldCheck,
  card: CreditCard,
  return: RotateCcw,
  sparkles: Sparkles,
  package: Package,
  headset: Headset,
  badge: BadgeCheck,
  cash: Banknote,
  clock: Clock3,
};

const WHY_ANIMATIONS: Record<string, string> = {
  float: "dm-icon-float",
  pulse: "dm-icon-pulse",
  bounce: "dm-icon-bounce",
  glow: "dm-icon-glow",
};

const whyTitleSizes: Record<string, string> = {
  sm: "text-[17px] sm:text-[19px]",
  md: "text-[20px] sm:text-[23px]",
  lg: "text-[24px] sm:text-[28px]",
  xl: "text-[28px] sm:text-[34px]",
};

const whyEyebrowSizes: Record<string, string> = {
  sm: "text-[9px]",
  md: "text-[10px]",
  lg: "text-[11.5px]",
};

const whyFonts: Record<string, string> = {
  sans: "var(--font-sans)",
  display: "var(--font-display)",
  bangla: "var(--font-bangla), \"Noto Sans Bengali\", \"Nirmala UI\", \"SolaimanLipi\", var(--font-sans)",
};

function WhyBlock({ row }: { row: WhyRow }) {
  if (row.items.length === 0) return null;
  const centered = row.align === "center";

  return (
    <section style={{ fontFamily: whyFonts[row.font ?? "sans"] }}>
      <div className={cn("mb-4", centered ? "text-center" : "text-left")}>
        {row.eyebrow && (
          <p
            className={cn(
              "mb-1 font-bold uppercase tracking-[0.18em] text-brand-600",
              whyEyebrowSizes[row.eyebrowSize ?? "md"]
            )}
          >
            {row.eyebrow}
          </p>
        )}
        <h2
          className={cn(
            "font-extrabold tracking-tight text-ink-900",
            whyTitleSizes[row.titleSize ?? "md"],
            row.font === "display" && "font-display"
          )}
        >
          {row.title}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {row.items.map((item) => {
          const Icon = item.icon ? WHY_ICONS[item.icon] : undefined;
          const animation = WHY_ANIMATIONS[item.animation ?? "float"];
          return (
            <div
              key={item.id}
              className={cn(
                "group relative overflow-hidden rounded-2xl border border-ink-100 bg-white p-4 transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-[0_18px_36px_-24px_rgba(29,78,216,0.55)]",
                centered && "text-center"
              )}
            >
              <span className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-brand-50 opacity-0 transition duration-500 group-hover:opacity-100" />
              <span
                className={cn(
                  "relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700 ring-1 ring-brand-100/80 transition duration-300 group-hover:from-brand-600 group-hover:to-brand-500 group-hover:text-white group-hover:ring-brand-500",
                  centered && "mx-auto"
                )}
              >
                <span className={cn("grid place-items-center", animation)}>
                  {Icon ? <Icon size={18} strokeWidth={2.1} /> : <span className="text-[17px]">{item.emoji}</span>}
                </span>
              </span>
              <p className="relative mt-2.5 text-[12.5px] font-bold text-ink-900">{item.title}</p>
              <p className="relative mt-0.5 text-[10.5px] leading-snug text-ink-500">{item.text}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CategoryBlock({ row }: { row: CategoriesRow }) {
  return (
    <section>
      <SectionHeading eyebrow={row.eyebrow} title={row.title} description={row.description} />
      <CategoryTiles slugs={row.categorySlugs} />
    </section>
  );
}

function resolveProducts(row: ProductsRow, catalogProducts: ReturnType<typeof useCatalog>["products"]): Product[] {
  let list: Product[] = [];

  switch (row.mode) {
    case "latest":
      list = newArrivals;
      break;
    case "new": {
      const fresh = storeProducts.filter((product) => product.badge === "new");
      list = fresh.length > 0 ? fresh : newArrivals;
      break;
    }
    case "custom": {
      const byId = new Map(storeProducts.map((product) => [product.id, product]));
      list = row.productIds.map((id) => byId.get(id)).filter((product): product is Product => Boolean(product));
      break;
    }
    default: {
      const status = row.mode === "upcoming" ? "coming-soon" : row.mode === "preorder" ? "pre-order" : "out-of-stock";
      const ids = new Set(catalogProducts.filter((product) => product.stockStatus === status).map((product) => product.id));
      list = storeProducts.filter((product) => ids.has(product.id));
    }
  }

  const limit = Math.max(1, row.limit || 10);
  return list.slice(0, limit);
}

function ProductBlock({ row }: { row: ProductsRow }) {
  const { products: catalogProducts } = useCatalog();
  const list = useMemo(() => resolveProducts(row, catalogProducts), [row, catalogProducts]);

  if (list.length === 0) return null;

  return (
    <ProductSection
      eyebrow={row.eyebrow}
      title={row.title}
      description={row.description}
      href={row.href}
      linkLabel={row.linkLabel}
      products={list}
    />
  );
}

function BannerBlock({ row }: { row: BannerRow }) {
  const height = Math.max(120, row.height || 220);

  const content = (
    <div className="relative overflow-hidden rounded-2xl bg-ink-900" style={{ height }}>
      {row.image ? (
        <ContentImage src={row.image} alt={row.caption || ""} fit={row.fit === "contain" ? "contain" : "cover"} />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_20%_0%,#123a8a_0%,#0a1630_55%,#070c18_100%)]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950/85 via-ink-950/45 to-transparent" />
      <div className="relative flex h-full flex-col justify-center p-5 sm:p-8">
        {row.eyebrow && (
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-300">{row.eyebrow}</p>
        )}
        {row.caption && (
          <p className="mt-1.5 max-w-2xl whitespace-pre-line font-display text-[18px] font-extrabold leading-snug text-white sm:text-[22px]">
            {row.caption}
          </p>
        )}
        {row.link && (
          <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[11.5px] font-bold text-ink-900 transition group-hover:bg-brand-50">
            Shop now <ArrowRight size={13} />
          </span>
        )}
      </div>
    </div>
  );

  if (!row.link) return content;

  return (
    <Link href={row.link} className="group block">
      {content}
    </Link>
  );
}

function BrandsBlock({ row }: { row: BrandsRow }) {
  return (
    <BrandStrip
      slugs={row.brandSlugs}
      eyebrow={row.eyebrow}
      title={row.title}
      description={row.description}
    />
  );
}

function HomeRowView({ row }: { row: HomeRow }) {
  switch (row.type) {
    case "hero":
      return <HeroBlock row={row} />;
    case "why":
      return <WhyBlock row={row} />;
    case "categories":
      return <CategoryBlock row={row} />;
    case "products":
      return <ProductBlock row={row} />;
    case "banner":
      return <BannerBlock row={row} />;
    case "brands":
      return <BrandsBlock row={row} />;
    default:
      return null;
  }
}

export function HomeContent() {
  const { rows } = useContent();
  const visibleRows = rows.filter((row) => row.visible);

  if (visibleRows.length === 0) {
    return (
      <div className="container-page py-16 text-center">
        <p className="font-display text-[20px] font-bold text-ink-900">Homepage content is being updated</p>
        <p className="mt-2 text-[12.5px] text-ink-500">Please check back shortly, or browse the full catalogue.</p>
        <Link href="/products" className="btn btn-primary mt-5">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page space-y-7 py-4 lg:space-y-9 lg:py-6">
      {visibleRows.map((row) => (
        <HomeRowView key={row.id} row={row} />
      ))}
    </div>
  );
}
