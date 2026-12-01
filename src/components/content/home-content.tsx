"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
  ShoppingCart,
  Sparkles,
  Star,
  Ticket,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { CategoryTiles } from "@/components/home/category-tiles";
import { BrandStrip } from "@/components/home/brand-strip";
import { ProductCard } from "@/components/product-card";
import { ProductSection } from "@/components/home/product-section";
import { SectionHeading } from "@/components/section-heading";
import { useCatalog } from "@/components/catalog-provider";
import { useContent } from "@/components/content-provider";
import { useStore } from "@/components/store-provider";
import { formatBDT, newArrivals, products as storeProducts } from "@/lib/data";
import type { BuilderItem, HomeRow, HeroSlideContent, SideCard } from "@/lib/content";
import { bannerWidthPercent, rowDeviceOffClasses } from "@/lib/content";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

type HeroRow = Extract<HomeRow, { type: "hero" }>;
type WhyRow = Extract<HomeRow, { type: "why" }>;
type CategoriesRow = Extract<HomeRow, { type: "categories" }>;
type ProductsRow = Extract<HomeRow, { type: "products" }>;
type BannerRow = Extract<HomeRow, { type: "banner" }>;
type PromoRow = Extract<HomeRow, { type: "promo" }>;
type SliderRow = Extract<HomeRow, { type: "slider" }>;
type BrandsRow = Extract<HomeRow, { type: "brands" }>;
type BuildersRow = Extract<HomeRow, { type: "builders" }>;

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
  opacity,
}: {
  src: string;
  alt: string;
  fit: "cover" | "contain";
  priority?: boolean;
  sizes?: string;
  opacity?: number;
}) {
  // Local files and Cloudinary uploads can go through next/image (WebP/AVIF + right-sized variants);
  // any other external URL is passed through untouched.
  const optimizable = src.startsWith("/") || src.startsWith("https://res.cloudinary.com/");
  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      unoptimized={!optimizable}
      sizes={sizes ?? "100vw"}
      style={opacity !== undefined && opacity < 100 ? { opacity: Math.max(0, opacity) / 100 } : undefined}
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
                opacity={slide.imageOpacity ?? 100}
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

function SideCards({
  cards,
  variant,
  className,
}: {
  cards: SideCard[];
  variant: "stack" | "row";
  className?: string;
}) {
  if (cards.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap gap-3", variant === "stack" && "lg:flex-col", className)}>
      {cards.map((card) => {
        const tone = sideTones[card.tone] ?? sideTones.brand;
        const percent = bannerWidthPercent(card.width);
        const style = percent
          ? { flexBasis: `calc(${percent}% - 8px)`, flexGrow: 0, minWidth: 150 }
          : variant === "row"
            ? { flexBasis: "calc(33.333% - 8px)", flexGrow: 1, minWidth: 220 }
            : { flex: "1 1 auto", minWidth: 190 };
        return (
          <Link
            key={card.id}
            href={card.href || "/products"}
            style={style}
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

  const slidePercent = bannerWidthPercent(row.slideWidth);

  if (!slidePercent) {
    if (row.sideCards.length === 0) {
      return <HeroSlides slides={row.slides} />;
    }
    return (
      <div className="grid gap-3 lg:grid-cols-[1fr_286px]">
        <HeroSlides slides={row.slides} />
        <SideCards cards={row.sideCards} variant="stack" />
      </div>
    );
  }

  const full = slidePercent >= 100;

  return (
    <div className="flex flex-wrap gap-3">
      <div
        className={full ? "w-full" : "min-w-[300px] flex-1"}
        style={full ? undefined : { flexBasis: `calc(${slidePercent}% - 6px)`, flexGrow: 0 }}
      >
        <HeroSlides slides={row.slides} />
      </div>
      {row.sideCards.length > 0 && (
        <SideCards
          cards={row.sideCards}
          variant={full || row.sideCards.some((card) => card.width) ? "row" : "stack"}
          className={full ? "w-full" : "min-w-[220px] flex-1"}
        />
      )}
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
  const align = row.heading?.align ?? row.align ?? "left";
  const centered = align === "center";
  const color = row.heading?.color?.trim() || undefined;
  const fontSize = row.heading?.fontSize;

  return (
    <section style={{ fontFamily: whyFonts[row.font ?? "sans"] }}>
      <div className={cn("mb-4", centered ? "text-center" : align === "right" ? "text-right" : "text-left")}>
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
          style={{
            ...(color ? { color } : {}),
            ...(fontSize ? { fontSize: `${fontSize}px`, lineHeight: 1.05 } : {}),
          }}
          className={cn(
            "font-extrabold tracking-tight text-ink-900",
            whyTitleSizes[row.titleSize ?? "md"],
            row.font === "display" && "font-display"
          )}
        >
          {row.title}
        </h2>
        {row.heading?.underline && (
          <span
            aria-hidden
            className={cn("mt-2 block h-[3px] w-11 rounded-full", centered && "mx-auto", align === "right" && "ml-auto")}
            style={{ background: color ? `linear-gradient(90deg, ${color}, ${color}33)` : "linear-gradient(90deg, #ef4a23, #ffb27a)" }}
          />
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {row.items.map((item, index) => {
          const Icon = item.icon ? WHY_ICONS[item.icon] : undefined;
          const animation = WHY_ANIMATIONS[item.animation ?? "float"];
          return (
            <div
              key={item.id}
              style={{ animationDelay: `${Math.min(index, 7) * 50}ms` }}
              className={cn(
                "dm-tile-in group relative overflow-hidden rounded-2xl border border-ink-100 bg-white p-4 transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-[0_18px_36px_-24px_rgba(29,78,216,0.55)]",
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
  const showEyebrow =
    row.eyebrow.trim().length > 0 && row.eyebrow.trim().toLowerCase() !== row.title.trim().toLowerCase();
  return (
    <section className="dm-category-section">
      <SectionHeading
        eyebrow={showEyebrow ? row.eyebrow : undefined}
        title={row.title}
        description={row.description || undefined}
        align={row.heading?.align ?? "center"}
        color={row.heading?.color}
        underline={row.heading?.underline}
        fontSize={row.heading?.fontSize}
        className="mb-5 sm:mb-6"
      />
      <CategoryTiles slugs={row.categorySlugs} devices={row.categoryDevices} />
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

function ProductBlock({ row, eager }: { row: ProductsRow; eager?: boolean }) {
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
      heading={row.heading}
      eagerCount={eager ? 4 : 0}
    />
  );
}

function BannerBlock({ row }: { row: BannerRow }) {
  const height = Math.max(120, row.height || 220);

  const content = (
    <div className="relative overflow-hidden rounded-2xl bg-ink-900" style={{ height }}>
      {row.image ? (
        <ContentImage
          src={row.image}
          alt={row.caption || ""}
          fit={row.fit === "contain" ? "contain" : "cover"}
          opacity={row.imageOpacity ?? 100}
        />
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

function LazyVideo({ src, poster, style }: { src: string; poster?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.src = src;
      void el.play().catch(() => {});
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setActive(true);
      },
      { rootMargin: "300px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [src]);

  useEffect(() => {
    const el = ref.current;
    if (active && el) void el.play().catch(() => {}); // autoplay can be blocked; the poster stays visible
  }, [active]);

  return (
    <video
      ref={ref}
      src={active ? src : undefined}
      poster={poster || undefined}
      muted
      loop
      playsInline
      preload="none"
      style={style}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

function BuilderMedia({ item }: { item: BuilderItem }) {
  if (!item.media) {
    return <div className="absolute inset-0 bg-[radial-gradient(120%_140%_at_100%_0%,#123a8a_0%,#0a1630_55%,#070c18_100%)]" />;
  }
  const mediaOpacity = item.mediaOpacity ?? 100;
  const mediaStyle = mediaOpacity < 100 ? { opacity: Math.max(0, mediaOpacity) / 100 } : undefined;
  if (item.mediaType === "video") {
    return <LazyVideo src={item.media} poster={item.poster} style={mediaStyle} />;
  }
  return <ContentImage src={item.media} alt="" fit="cover" sizes="(max-width: 768px) 100vw, 33vw" opacity={mediaOpacity} />;
}

function BuildersBlock({ row }: { row: BuildersRow }) {
  if (row.items.length === 0) return null;

  return (
    <section>
      <SectionHeading
        eyebrow={row.eyebrow}
        title={row.title}
        description={row.description}
        align={row.heading?.align ?? "left"}
        color={row.heading?.color}
        underline={row.heading?.underline}
        fontSize={row.heading?.fontSize}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {row.items.map((item) => (
          <article
            key={item.id}
            className="group relative flex min-h-[270px] flex-col justify-end overflow-hidden rounded-2xl bg-ink-900 shadow-[0_14px_34px_-22px_rgba(11,18,36,0.65)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-22px_rgba(239,74,35,0.5)]"
          >
            <div className="absolute inset-0 transition duration-500 group-hover:scale-[1.05]">
              <BuilderMedia item={item} />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/55 to-ink-950/5" />
            <div className="relative p-4 text-white">
              {item.tags.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white/12 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white/85 ring-1 ring-white/15 backdrop-blur"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <h3 className="font-display text-[18px] font-extrabold leading-tight">{item.title}</h3>
              {item.text && <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-white/70">{item.text}</p>}
              {item.cta && (
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-ink-900 transition group-hover:bg-[#ef4a23] group-hover:text-white">
                  {item.cta}
                  <ArrowRight size={12} />
                </span>
              )}
            </div>
            <Link href={item.href || "/builder"} className="absolute inset-0" aria-label={item.title}>
              <span className="sr-only">{item.title}</span>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

function BrandsBlock({ row }: { row: BrandsRow }) {
  return (
    <BrandStrip
      slugs={row.brandSlugs}
      eyebrow={row.eyebrow}
      title={row.title}
      description={row.description}
      heading={row.heading}
    />
  );
}

function PromoBlock({ row }: { row: PromoRow }) {
  const { products: catalogProducts } = useCatalog();
  const { addToCart } = useStore();
  const product = row.productId
    ? (catalogProducts.find((item) => item.id === row.productId || item.slug === row.productId) ??
      storeProducts.find((item) => item.id === row.productId || item.slug === row.productId))
    : undefined;

  const title = row.title || product?.name || "";
  const description = row.description || product?.short || "";
  const image = row.image || product?.images[0] || "";
  const href = row.href || (product ? `/product/${product.slug}` : "/products");
  const fontSize = row.fontSize || 52;
  const titleStyle = { fontSize: `${fontSize}px`, lineHeight: 1.03 };
  const dark = row.theme !== "light";
  const inStock = product ? product.stock > 0 : false;

  if (row.layout === "split") {
    return (
      <section className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-[0_20px_50px_-38px_rgba(11,18,36,0.45)]">
        <div className="grid lg:grid-cols-2">
          <div className="relative min-h-[240px] overflow-hidden bg-[radial-gradient(120%_120%_at_20%_0%,#eef4ff_0%,#f8fafc_60%,#eef2f7_100%)] sm:min-h-[320px] lg:min-h-[400px]">
            {image ? (
              <ContentImage src={image} alt={title} fit="contain" sizes="(max-width: 1024px) 100vw, 50vw" />
            ) : (
              <span className="absolute inset-0 grid place-items-center font-display text-[14px] font-bold text-ink-300">
                Product photo
              </span>
            )}
          </div>
          <div className="flex flex-col justify-center gap-3 p-5 sm:p-8">
            {row.eyebrow && (
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#fff4ed] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#e4430f] ring-1 ring-[#fda674]/50">
                <span className="h-1.5 w-1.5 rounded-full bg-[#ef4a23]" />
                {row.eyebrow}
              </span>
            )}
            <h2 style={titleStyle} className="font-display font-extrabold tracking-tight text-ink-900">
              {title}
            </h2>
            {description && <p className="max-w-lg text-[12.5px] leading-relaxed text-ink-500">{description}</p>}
            {product && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="font-display text-[24px] font-extrabold text-ink-900">{formatBDT(product.price)}</span>
                {product.oldPrice && product.oldPrice > product.price && (
                  <span className="text-[13px] font-medium text-ink-400 line-through">{formatBDT(product.oldPrice)}</span>
                )}
                <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-ink-500">
                  <Star size={12} className="fill-amber-400 text-amber-400" />
                  {product.rating.toFixed(1)} ({product.reviewCount})
                </span>
                <span className={cn("text-[11px] font-bold", inStock ? "text-emerald-600" : "text-deal-500")}>
                  {inStock ? `In stock (${product.stock})` : "Out of stock"}
                </span>
              </div>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              {row.cta && (
                <Link href={href} className="btn btn-primary">
                  {row.cta} <ArrowRight size={14} />
                </Link>
              )}
              {product && inStock && (
                <button type="button" onClick={() => addToCart(product.slug)} className="btn btn-ghost">
                  <ShoppingCart size={14} /> Add to cart
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-2xl bg-ink-900" style={{ minHeight: Math.max(220, row.height || 360) }}>
      {image ? (
        <ContentImage src={image} alt={title} fit="cover" opacity={row.imageOpacity ?? 100} />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_85%_10%,#123a8a_0%,#0a1630_45%,#070c18_100%)]" />
      )}
      <div
        className={cn(
          "absolute inset-0",
          dark ? "bg-gradient-to-r from-ink-950/92 via-ink-950/60 to-ink-950/10" : "bg-gradient-to-r from-white/95 via-white/80 to-white/10"
        )}
      />
      <div className="relative flex min-h-[inherit] flex-col justify-center p-6 sm:p-10 lg:p-12">
        <div className="max-w-2xl">
          {row.eyebrow && (
            <p className={cn("text-[10.5px] font-bold uppercase tracking-[0.18em]", dark ? "text-brand-300" : "text-[#e4430f]")}>
              {row.eyebrow}
            </p>
          )}
          {title && (
            <h2 style={titleStyle} className={cn("mt-2 font-display font-extrabold tracking-tight", dark ? "text-white" : "text-ink-900")}>
              {title}
            </h2>
          )}
          {description && (
            <p className={cn("mt-2.5 max-w-xl whitespace-pre-line text-[12.5px] leading-relaxed", dark ? "text-white/65" : "text-ink-500")}>
              {description}
            </p>
          )}
          {row.cta && (
            <Link href={href} className={cn("btn mt-4", dark ? "bg-white text-ink-900 hover:bg-brand-50" : "bg-brand-600 text-white hover:bg-brand-700")}>
              {row.cta} <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function SliderBlock({ row }: { row: SliderRow }) {
  const { products: catalogProducts, categories: catalogCategories } = useCatalog();
  const scroller = useRef<HTMLDivElement>(null);

  const list = useMemo(() => {
    const source = catalogProducts.length > 0 ? catalogProducts : storeProducts;
    const active = (product: Product) => (product as Product & { active?: boolean }).active !== false;
    let items: Product[];
    if (row.source === "custom") {
      const picked = new Set(row.productIds);
      const seen = new Set<string>();
      items = [...catalogProducts, ...storeProducts].filter((product) => {
        if (!picked.has(product.id) && !picked.has(product.slug)) return false;
        if (seen.has(product.slug)) return false;
        seen.add(product.slug);
        return true;
      });
    } else if (row.categorySlug) {
      // Catalog categories and seeded product slugs differ (laptop vs laptops), so match on
      // the slug tree plus a singular/plural-tolerant comparison.
      const slug = row.categorySlug;
      const key = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
      const singular = (value: string) => key(value).replace(/s$/, "");
      const category = catalogCategories.find((item) => item.slug === slug);
      const slugs = [slug];
      if (category) {
        const walk = (parentId: string) => {
          catalogCategories
            .filter((item) => item.parentId === parentId)
            .forEach((child) => {
              slugs.push(child.slug);
              walk(child.id);
            });
        };
        walk(category.id);
      }
      const keys = slugs.map(key);
      const singulars = slugs.map(singular);
      items = source.filter((product) => {
        if (!active(product)) return false;
        const extra = product as Product & { subSlug?: string; childSlug?: string };
        const productKeys = [product.category, product.subcategory, extra.subSlug, extra.childSlug].filter(Boolean) as string[];
        if (productKeys.some((value) => keys.includes(key(value)))) return true;
        if (productKeys.some((value) => singulars.includes(singular(value)))) return true;
        return Boolean(category && productKeys.some((value) => key(value) === key(category.name)));
      });
    } else {
      items = source.filter(active);
    }
    return items.slice(0, Math.max(1, row.limit || 10));
  }, [catalogCategories, catalogProducts, row.categorySlug, row.limit, row.productIds, row.source]);

  if (list.length === 0) return null;

  const scroll = (direction: -1 | 1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(240, el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <section>
      <SectionHeading
        eyebrow={row.eyebrow}
        title={row.title}
        description={row.description}
        href={row.href}
        linkLabel={row.linkLabel}
        align={row.heading?.align ?? "left"}
        color={row.heading?.color}
        underline={row.heading?.underline}
        fontSize={row.heading?.fontSize}
      />
      <div className="relative">
        <div
          ref={scroller}
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {list.map((product) => (
            <div key={product.id} className="w-[160px] shrink-0 snap-start sm:w-[188px] lg:w-[208px]">
              <ProductCard product={product} className="h-full" />
            </div>
          ))}
        </div>
        {list.length > 2 && (
          <>
            <button
              type="button"
              aria-label="Scroll products left"
              onClick={() => scroll(-1)}
              className="absolute -left-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-ink-100 bg-white text-ink-700 shadow-card transition hover:border-brand-300 hover:text-brand-700 lg:grid"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Scroll products right"
              onClick={() => scroll(1)}
              className="absolute -right-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-ink-100 bg-white text-ink-700 shadow-card transition hover:border-brand-300 hover:text-brand-700 lg:grid"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function HomeRowView({ row, eager }: { row: HomeRow; eager?: boolean }) {
  switch (row.type) {
    case "hero":
      return <HeroBlock row={row} />;
    case "why":
      return <WhyBlock row={row} />;
    case "categories":
      return <CategoryBlock row={row} />;
    case "products":
      return <ProductBlock row={row} eager={eager} />;
    case "banner":
      return <BannerBlock row={row} />;
    case "promo":
      return <PromoBlock row={row} />;
    case "slider":
      return <SliderBlock row={row} />;
    case "builders":
      return <BuildersBlock row={row} />;
    case "brands":
      return <BrandsBlock row={row} />;
    default:
      return null;
  }
}

export function HomeContent() {
  const { rows } = useContent();
  const visibleRows = rows.filter((row) => row.visible);
  const firstProductsRow = visibleRows.findIndex((row) => row.type === "products" && row.visible);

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
      {visibleRows.map((row, index) => {
        const off = rowDeviceOffClasses(row.devices);
        return (
          <div key={row.id} className={off || undefined} data-home-row={row.id}>
            <HomeRowView row={row} eager={index === firstProductsRow} />
          </div>
        );
      })}
    </div>
  );
}
