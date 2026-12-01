"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Camera,
  ChevronDown,
  ChevronRight,
  Cpu,
  Gamepad2,
  GitCompareArrows,
  Heart,
  Home,
  Keyboard,
  Laptop,
  LayoutGrid,
  Mail,
  Menu,
  Monitor,
  Printer,
  Router,
  Server,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tablet,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { useAuth } from "@/components/auth-provider";
import { SearchBox } from "@/components/search-box";
import { CartDrawer } from "@/components/cart-drawer";
import { useStore } from "@/components/store-provider";
import { useSiteSettings } from "@/components/site-settings-provider";
import { brand } from "@/lib/brand";
import { brandName, categories as dataCategories } from "@/lib/data";
import { useCatalog } from "@/components/catalog-provider";
import { childCategories, type CatalogCategory, type CatalogProduct } from "@/lib/catalog";
import { iconFor } from "@/lib/category-icons";
import { cn } from "@/lib/utils";

const isExternal = (href: string) => /^(https?:|tel:|mailto:)/.test(href);

function SmartLink({
  href,
  className,
  children,
  onClick,
  target,
  rel,
  title,
  "aria-label": ariaLabel,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
  target?: string;
  rel?: string;
  title?: string;
  "aria-label"?: string;
}) {
  if (isExternal(href)) {
    return (
      <a href={href} className={className} onClick={onClick} target={target} rel={rel} title={title} aria-label={ariaLabel}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} onClick={onClick} title={title} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}

type MegaBrand = { slug: string; name: string; count: number };
type MegaChild = { slug: string; name: string; href: string; count: number; brands: MegaBrand[] };
type MegaSubcategory = {
  slug: string;
  name: string;
  href: string;
  count: number;
  brands: MegaBrand[];
  children: MegaChild[];
};
type MegaInfo = {
  slug: string;
  name: string;
  tagline: string;
  href: string;
  total: number;
  brands: MegaBrand[];
  subcategories: MegaSubcategory[];
};
type NavEntry = { id: string; label: string; href: string; mega: MegaInfo | null };

const categoryIconMap: Record<string, LucideIcon> = {
  laptops: Laptop,
  "desktop-pcs": Server,
  monitors: Monitor,
  printers: Printer,
  networking: Router,
  "cc-cameras": Camera,
  components: Cpu,
  accessories: Keyboard,
  gaming: Gamepad2,
  "mobile-phones": Smartphone,
  mobiles: Smartphone,
  tablets: Tablet,
};

function CategoryGlyph({ slug, size = 15, className }: { slug: string; size?: number; className?: string }) {
  const Icon = categoryIconMap[slug] ?? LayoutGrid;
  return <Icon size={size} className={className} />;
}

function BrandRow({
  href,
  name,
}: {
  href: string;
  name: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-ink-700 transition hover:bg-[#fff4ed] hover:text-[#bd330b]"
    >
      {name}
    </Link>
  );
}

function brandHref(mega: MegaInfo, sub: MegaSubcategory, child: MegaChild | null, brand: MegaBrand) {
  return `/category/${mega.slug}?sub=${sub.slug}${child ? `&child=${child.slug}` : ""}&brand=${brand.slug}`;
}

function SubFlyout({
  mega,
  sub,
  side,
}: {
  mega: MegaInfo;
  sub: MegaSubcategory;
  side: string;
}) {
  const [childSlug, setChildSlug] = useState<string | null>(null);

  if (sub.children.length === 0) {
    return (
      <div className={cn("absolute top-0 z-20 w-[200px]", side)}>
        <div className="animate-mega-child-in rounded-xl border border-ink-100 bg-white p-1.5 shadow-[0_18px_44px_-20px_rgba(4,14,21,0.5)]">
          {sub.brands.map((brand) => (
            <BrandRow key={brand.slug} href={brandHref(mega, sub, null, brand)} name={brand.name} />
          ))}
        </div>
      </div>
    );
  }

  const activeChild = sub.children.find((child) => child.slug === childSlug) ?? null;

  return (
    <div className={cn("absolute top-0 z-20 w-[220px]", side)}>
      <div className="animate-mega-child-in rounded-xl border border-ink-100 bg-white p-1.5 shadow-[0_18px_44px_-20px_rgba(4,14,21,0.5)]">
        {sub.children.map((child) => {
          const brands = child.brands.length > 0 ? child.brands : sub.brands;
          return (
            <div key={child.slug} className="relative" onMouseEnter={() => setChildSlug(child.slug)}>
              <Link
                href={child.href}
                className="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-ink-700 transition hover:bg-[#fff4ed] hover:text-[#bd330b]"
              >
                <span className="min-w-0 truncate">{child.name}</span>
                {brands.length > 0 && (
                  <ChevronRight
                    size={13}
                    className="shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-[#e4430f]"
                  />
                )}
              </Link>
              {activeChild?.slug === child.slug && brands.length > 0 && (
                <div className={cn("absolute top-0 z-10 w-[190px]", side)}>
                  <div className="animate-mega-child-in rounded-xl border border-ink-100 bg-white p-1.5 shadow-[0_18px_44px_-20px_rgba(4,14,21,0.5)]">
                    {brands.map((brand) => (
                      <BrandRow key={brand.slug} href={brandHref(mega, sub, child, brand)} name={brand.name} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MegaPanel({ mega, align = "left" }: { mega: MegaInfo; align?: "left" | "right" }) {
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const active = mega.subcategories.find((sub) => sub.slug === activeSlug) ?? null;
  const flyoutSide = align === "right" ? "right-full pr-2.5" : "left-full pl-2.5";

  return (
    <div className="animate-mega-in w-[min(240px,calc(100vw-32px))] rounded-b-xl border border-ink-100 border-t-2 border-t-[#ef4a23] bg-white p-1.5 shadow-[0_28px_60px_-24px_rgba(4,14,21,0.55)]">
      {mega.subcategories.map((sub) => {
        const SubIcon = iconFor(sub.name, sub.slug);
        const isActive = active?.slug === sub.slug;
        const hasNext = sub.children.length > 0 || sub.brands.length > 0;
        return (
          <div key={sub.slug} className="relative" onMouseEnter={() => setActiveSlug(sub.slug)}>
            <Link
              href={sub.href}
              className={cn(
                "group flex items-center gap-2 rounded-lg px-2 py-2 text-[12.5px] font-semibold transition",
                isActive ? "bg-[#fff1ec] text-[#bd330b]" : "text-ink-700 hover:bg-[#fff4ed] hover:text-[#bd330b]"
              )}
            >
              <span
                className={cn(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-md ring-1 transition",
                  isActive
                    ? "bg-white text-[#ef4a23] ring-[#ffd9c7]"
                    : "bg-ink-50 text-[#5b6b84] ring-ink-100 group-hover:bg-white group-hover:text-[#ef4a23] group-hover:ring-[#ffd9c7]"
                )}
              >
                <SubIcon size={13} />
              </span>
              <span className="min-w-0 flex-1 truncate">{sub.name}</span>
              {hasNext && (
                <ChevronRight
                  size={13}
                  className={cn(
                    "shrink-0 transition",
                    isActive ? "text-[#e4430f]" : "text-ink-300 group-hover:translate-x-0.5 group-hover:text-[#e4430f]"
                  )}
                />
              )}
            </Link>
            {isActive && hasNext && <SubFlyout mega={mega} sub={sub} side={flyoutSide} />}
          </div>
        );
      })}
      {mega.subcategories.length === 0 && (
        <p className="px-2 py-2.5 text-[12px] text-ink-500">
          Browse the full {mega.name} range with live stock and prices.
        </p>
      )}
    </div>
  );
}

function catalogBrands(list: CatalogProduct[], label: (slug: string) => string | null): MegaBrand[] {
  const counts = new Map<string, number>();
  list.forEach((product) => counts.set(product.brand, (counts.get(product.brand) ?? 0) + 1));
  return Array.from(counts)
    .map(([slug, count]) => ({ slug, name: label(slug), count }))
    .filter((brand): brand is MegaBrand => Boolean(brand.name))
    .sort((a, b) => b.count - a.count);
}

function buildCatalogMega(
  main: CatalogCategory,
  tree: CatalogCategory[],
  catalogProducts: CatalogProduct[],
  label: (slug: string) => string | null
): MegaInfo {
  const inMain = catalogProducts.filter((product) => product.active && product.category === main.slug);
  const subcategories = childCategories(tree, main.id)
    .filter((sub) => sub.visible)
    .map((sub) => {
      const subList = inMain.filter((product) => (product.subSlug || "") === sub.slug);
      const children = childCategories(tree, sub.id)
        .filter((child) => child.visible)
        .map((child) => {
          const childList = subList.filter((product) => product.childSlug === child.slug);
          const derived = catalogBrands(childList, label);
          const assigned = (child.brandSlugs ?? [])
            .map((slug) => {
              const name = label(slug);
              if (!name) return null;
              const count = childList.filter((product) => product.brand === slug).length;
              return { slug, name, count };
            })
            .filter((brand): brand is MegaBrand => Boolean(brand));
          const taken = new Set(assigned.map((brand) => brand.slug));
          return {
            slug: child.slug,
            name: child.name,
            href: `/category/${main.slug}?sub=${sub.slug}&child=${child.slug}`,
            count: childList.length,
            brands: [...assigned, ...derived.filter((brand) => !taken.has(brand.slug))],
          };
        });
      return {
        slug: sub.slug,
        name: sub.name,
        href: `/category/${main.slug}?sub=${sub.slug}`,
        count: subList.length,
        brands: catalogBrands(subList, label),
        children,
      };
    });
  return {
    slug: main.slug,
    name: main.name,
    tagline: dataCategories.find((category) => category.slug === main.slug)?.tagline ?? `Browse ${main.name}`,
    href: `/category/${main.slug}`,
    total: inMain.length,
    brands: catalogBrands(inMain, label),
    subcategories,
  };
}

const quickLinks = [
  { label: "Today's deals", href: "/products?deal=1" },
  { label: "My account", href: "/account" },
  { label: "My orders", href: "/account/orders" },
  { label: "Wishlist", href: "/wishlist" },
  { label: "Compare", href: "/compare" },
  { label: "Admin dashboard", href: "/admin" },
  { label: "Contact us", href: "/contact" },
];

const headerTileClass =
  "dm-header-tile group relative flex h-10 min-w-[40px] flex-col items-center justify-center gap-[3px] rounded-[9px] px-1.5 text-white sm:h-[44px] sm:min-w-[58px] sm:px-3 lg:min-w-[62px]";

const tileIconClass = "transition-transform duration-200";

function TileBadge({ count }: { count: number }) {
  return (
    <span className="absolute -right-2.5 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-[#ef4a23] px-1 text-[10px] font-bold leading-none text-white">
      {count}
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { cartCount, wishlist, compare, openCart } = useStore();
  const { categories: catalogTree, products: catalogProducts, brands: catalogBrandList } = useCatalog();
  const { settings } = useSiteSettings();
  const { user } = useAuth();
  const accountLabel = user ? user.name.split(" ")[0] : settings.actions.account.label;
  const accountCaption = user ? "My account" : "Login / Register";
  const { actions, marquee } = settings;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMega, setOpenMega] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close overlays after route navigation
    setMobileOpen(false);
    setOpenMega(null);
    setMobileExpanded(null);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (isExternal(href)) return false;
    const path = href.split("?")[0];
    return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(path + "/");
  };

  const visibleMarquee = marquee.items.filter((item) => item.visible && item.text.trim());
  const visibleTopLinks = settings.topLinks.filter((link) => link.visible && link.label.trim());
  const visibleExtras = settings.extras.filter((item) => item.visible && item.label.trim());
  const showMarquee = marquee.enabled && visibleMarquee.length > 0;
  const showLinksBar = visibleTopLinks.length > 0;
  const builderHref = actions.builder.href.trim() || "/builder";

  const brandLabel = useCallback(
    (slug: string) => {
      const catalogBrand = catalogBrandList.find((item) => item.slug === slug);
      if (catalogBrand) return catalogBrand.visible ? catalogBrand.name : null;
      return brandName(slug);
    },
    [catalogBrandList]
  );

  const navEntries = useMemo<NavEntry[]>(
    () =>
      catalogTree
        .filter((category) => !category.parentId && category.visible)
        .map((main) => ({
          id: main.id,
          label: main.name,
          href: `/category/${main.slug}`,
          mega: buildCatalogMega(main, catalogTree, catalogProducts, brandLabel),
        })),
    [catalogTree, catalogProducts, brandLabel]
  );

  const closeMega = () => {
    setOpenMega(null);
  };

  return (
    <>
      {(showMarquee || showLinksBar) && (
        <div className={cn("bg-[#040e15] text-white", !showMarquee && "hidden md:block")}>
          <div className="container-page flex h-9 items-center gap-3 lg:gap-5">
            {showMarquee && (
              <>
                <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-[#ef4a23]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#ffb49c] ring-1 ring-[#ef4a23]/30 sm:inline-flex">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ef4a23]" />
                  Live
                </span>
                <div className="min-w-0 flex-1 overflow-hidden [container-type:inline-size] [mask-image:linear-gradient(90deg,transparent,black_18px,black_calc(100%-18px),transparent)]">
                  <div
                    className="flex w-max animate-marquee-pass items-center gap-7 pr-7"
                    style={{ animationDuration: `${Math.max(8, marquee.speed)}s` }}
                  >
                    {visibleMarquee.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-2 whitespace-nowrap text-[11.5px] font-medium text-[#ffd9cc]"
                      >
                        <span className="h-1 w-1 shrink-0 rounded-full bg-[#ef4a23]" />
                        {item.text}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}

            {showLinksBar && (
              <div
                className={cn(
                  "flex shrink-0 items-center gap-3.5 text-[11px] text-white/65 lg:gap-4",
                  showMarquee ? "hidden md:flex" : "ml-auto"
                )}
              >
                {visibleTopLinks.map((link) => (
                  <SmartLink
                    key={link.id}
                    href={link.href}
                    className={cn(
                      "whitespace-nowrap transition hover:text-[#ff8a5c]",
                      /deal|offer/i.test(link.href) && "font-semibold text-amber-400 hover:text-amber-300"
                    )}
                  >
                    {link.label}
                  </SmartLink>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <header className="sticky top-0 z-50 bg-[#081621] shadow-[0_2px_14px_rgba(0,0,0,0.35)]">
        <div className="container-page flex h-[64px] items-center gap-2 sm:gap-3 lg:h-[84px] lg:gap-5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/85 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <Menu size={22} />
          </button>

          <Logo dark compact className="shrink-0" />

          <div className="hidden min-w-0 flex-1 md:block lg:max-w-[660px]">
            <SearchBox showCategorySelect />
          </div>

          <div className="ml-auto flex items-center gap-1.5 lg:gap-2.5">
            {actions.builder.visible && (
              <SmartLink
                href={builderHref}
                title={actions.builder.label}
                aria-label={actions.builder.label}
                className="builder-shine group relative flex h-10 w-10 shrink-0 items-center justify-center gap-1 rounded-lg border border-white/25 bg-gradient-to-br from-[#ef4a23] to-[#ff7a45] p-0 text-white shadow-[0_0_10px_rgba(239,74,35,0.45)] transition hover:-translate-y-0.5 hover:shadow-[0_0_16px_rgba(239,74,35,0.7)] sm:h-[52px] sm:w-10 xl:w-auto xl:min-w-[168px] xl:flex-row xl:px-3"
              >
                <span className="relative grid place-items-center">
                  <Cpu size={18} />
                  <Camera size={9} className="absolute -bottom-1 -right-1.5 rounded-[3px] bg-amber-400 p-[1px] text-ink-950" />
                </span>
                <span className="flex flex-col items-center leading-tight xl:items-start">
                  <span className="hidden text-[8.5px] font-bold uppercase tracking-[0.12em] text-white/75 xl:block">
                    {actions.builder.caption}
                  </span>
                  <span className="hidden max-w-[140px] truncate text-[10px] font-bold leading-tight xl:block">
                    {actions.builder.label}
                  </span>
                </span>
              </SmartLink>
            )}

            <div className="flex items-center gap-[2px] rounded-[12px] border border-white/[0.12] bg-white/[0.06] p-[3px_5px] max-[560px]:gap-0 max-[560px]:border-0 max-[560px]:bg-transparent max-[560px]:p-0">
              {actions.wishlist.visible && (
                <Link href="/wishlist" title={actions.wishlist.label} aria-label={actions.wishlist.label} className={cn(headerTileClass, "hidden sm:flex")}>
                  <span className="relative grid place-items-center">
                    <Heart size={17} className={tileIconClass} />
                    <TileBadge count={wishlist.length} />
                  </span>
                  <span className="hidden max-w-[64px] truncate text-[11px] font-semibold leading-tight min-[1025px]:block">
                    {actions.wishlist.label}
                  </span>
                </Link>
              )}

              {actions.compare.visible && (
                <Link href="/compare" title={actions.compare.label} aria-label={actions.compare.label} className={cn(headerTileClass, "hidden sm:flex")}>
                  <span className="relative grid place-items-center">
                    <GitCompareArrows size={17} className={tileIconClass} />
                    <TileBadge count={compare.length} />
                  </span>
                  <span className="hidden max-w-[64px] truncate text-[11px] font-semibold leading-tight min-[1025px]:block">
                    {actions.compare.label}
                  </span>
                </Link>
              )}

              {actions.cart.visible && (
                <button type="button" onClick={openCart} title={actions.cart.label} aria-label={actions.cart.label} className={headerTileClass}>
                  <span className="relative grid place-items-center">
                    <ShoppingCart size={17} className={tileIconClass} />
                    <TileBadge count={cartCount} />
                  </span>
                  <span className="hidden max-w-[66px] truncate text-[11px] font-semibold leading-tight min-[1025px]:block">
                    {actions.cart.label}
                  </span>
                </button>
              )}

              {actions.account.visible && (
                <Link
                  href="/account"
                  title={`${accountCaption} — ${accountLabel}`}
                  aria-label={actions.account.label}
                  className={headerTileClass}
                >
                  <span className="grid place-items-center">
                    <User size={17} className={tileIconClass} />
                  </span>
                  <span className="hidden max-w-[96px] truncate text-[11px] font-semibold leading-tight min-[1025px]:block">
                    {accountCaption}
                  </span>
                </Link>
              )}

              {visibleExtras.map((extra) => (
                <SmartLink
                  key={extra.id}
                  href={extra.href}
                  title={extra.label}
                  aria-label={extra.label}
                  className={cn(headerTileClass, "hidden lg:flex")}
                >
                  <span className="grid place-items-center">
                    <Sparkles size={17} className={tileIconClass} />
                  </span>
                  <span className="hidden max-w-[84px] truncate text-[11px] font-semibold leading-tight min-[1025px]:block">
                    {extra.label}
                  </span>
                </SmartLink>
              ))}
            </div>
          </div>
        </div>

        <div className="container-page pb-2.5 md:hidden">
          <SearchBox />
        </div>

        {navEntries.length > 0 && (
          <div
            className="relative hidden border-t border-white/5 bg-[#040e15] lg:block"
            onMouseLeave={closeMega}
          >
            <div className="container-page relative">
              <nav className="flex w-full items-center">
                <Link
                  href="/"
                  aria-label="Home"
                  className={cn(
                    "inline-flex shrink-0 items-center border-b-2 px-2 py-2.5 transition",
                    pathname === "/"
                      ? "border-[#ef4a23] text-[#ff8a5c]"
                      : "border-transparent text-white/85 hover:border-[#ef4a23] hover:text-[#ff8a5c]"
                  )}
                >
                  <Home size={14} className="text-[#ef4a23]" />
                </Link>
                {navEntries.map((item, index) => {
                  const hasMega = Boolean(item.mega && item.mega.subcategories.length > 0);
                  const align: "left" | "right" = index >= Math.ceil(navEntries.length / 2) ? "right" : "left";
                  return (
                    <div
                      key={item.id}
                      className="relative shrink-0"
                      onMouseEnter={() => setOpenMega(hasMega ? item.id : null)}
                    >
                      <SmartLink
                        href={item.href}
                        title={hasMega ? `${item.label} — browse subcategories` : item.label}
                        className={cn(
                          "flex items-center gap-1 whitespace-nowrap border-b-2 px-1.5 py-2.5 text-[11px] font-semibold transition xl:px-2 xl:text-[11.5px]",
                          openMega === item.id || isActive(item.href)
                            ? "border-[#ef4a23] text-[#ff8a5c]"
                            : "border-transparent text-white/85 hover:border-[#ef4a23] hover:text-[#ff8a5c]"
                        )}
                      >
                        <span>{item.label}</span>
                        {hasMega && (
                          <ChevronDown
                            size={12}
                            strokeWidth={2.5}
                            className={cn(
                              "hidden shrink-0 opacity-70 transition-transform duration-200 xl:block",
                              openMega === item.id && "rotate-180 opacity-100"
                            )}
                          />
                        )}
                      </SmartLink>
                      {openMega === item.id && item.mega && (
                        <div className={cn("absolute top-full z-[60]", align === "right" ? "right-0" : "left-0")}>
                          <MegaPanel mega={item.mega} align={align} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </div>

          </div>
        )}

      </header>

      <div className={cn("fixed inset-0 z-[70] lg:hidden", mobileOpen ? "" : "pointer-events-none")}>
        <div
          onClick={() => setMobileOpen(false)}
          className={cn(
            "absolute inset-0 bg-ink-950/50 transition-opacity",
            mobileOpen ? "opacity-100" : "opacity-0"
          )}
        />
        <aside
          className={cn(
            "absolute left-0 top-0 flex h-full w-[86%] max-w-[340px] flex-col bg-white shadow-2xl transition-transform duration-300",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3.5">
            <Logo compact />
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="grid h-9 w-9 place-items-center rounded-full text-ink-400 hover:bg-ink-50"
            >
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">Shop by category</p>
            <ul className="space-y-1">
              {navEntries.map((item) => {
                const expanded = mobileExpanded === item.id;
                const hasMega = Boolean(item.mega && item.mega.subcategories.length > 0);
                return (
                  <li key={item.id}>
                    <div className="flex items-center gap-0.5">
                      <SmartLink
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-[13px] font-semibold text-ink-800 hover:bg-[#fff4ed] hover:text-[#bd330b]"
                      >
                        <CategoryGlyph
                          slug={item.mega?.slug ?? item.id}
                          size={14}
                          className="shrink-0 text-[#ef4a23]"
                        />
                        <span className="truncate">{item.label}</span>
                      </SmartLink>
                      {hasMega && (
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-label={`${expanded ? "Hide" : "Show"} ${item.label} subcategories`}
                          onClick={() => setMobileExpanded(expanded ? null : item.id)}
                          className={cn(
                            "grid h-8 w-8 shrink-0 place-items-center rounded-md text-ink-400 transition hover:bg-ink-50",
                            expanded && "text-[#bd330b]"
                          )}
                        >
                          <ChevronDown
                            size={15}
                            className={cn("transition-transform duration-200", expanded && "rotate-180")}
                          />
                        </button>
                      )}
                    </div>
                    {expanded && item.mega && (
                      <div className="mb-1 mt-0.5 overflow-hidden rounded-lg border border-ink-100">
                        <SmartLink
                          href={item.mega.href}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-2 border-b border-ink-100 bg-[#fff4ed]/50 px-3 py-2.5 text-[12.5px] font-bold text-ink-900"
                        >
                          <CategoryGlyph slug={item.mega.slug} size={14} className="text-[#ef4a23]" />
                          All {item.mega.name}
                        </SmartLink>
                        <div className="space-y-3 px-3 py-3">
                          {item.mega.subcategories.map((sub) => {
                            const SubIcon = iconFor(sub.name, sub.slug);
                            return (
                            <div key={sub.slug}>
                              <SmartLink
                                href={sub.href}
                                onClick={() => setMobileOpen(false)}
                                className="group flex items-center gap-2 text-[12px] font-bold text-ink-500 transition hover:text-[#bd330b]"
                              >
                                <span className="grid h-5 w-5 shrink-0 place-items-center rounded bg-ink-50 text-[#5b6b84] ring-1 ring-ink-100 transition group-hover:bg-[#fff4ed] group-hover:text-[#ef4a23]">
                                  <SubIcon size={12} />
                                </span>
                                {sub.name}
                                <ChevronRight size={12} className="text-ink-300 transition group-hover:translate-x-0.5" />
                              </SmartLink>
                              {sub.children.length > 0 && (
                                <ul className="mt-1.5 space-y-1">
                                  {sub.children.map((child) => (
                                    <li key={child.slug}>
                                      <SmartLink
                                        href={child.href}
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center gap-2 text-[11.5px] font-medium text-ink-700 transition hover:text-[#bd330b]"
                                      >
                                        <span className="h-px w-3 shrink-0 bg-ink-300" />
                                        {child.name}
                                      </SmartLink>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            );
                          })}
                          {item.mega.subcategories.length === 0 && (
                            <p className="text-[11.5px] text-ink-500">
                              Browse the full {item.mega.name} range with live stock and prices.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {actions.builder.visible && (
              <SmartLink
                href={builderHref}
                onClick={() => setMobileOpen(false)}
                className="mt-4 flex items-center gap-3 rounded-xl bg-gradient-to-r from-[#ef4a23] to-[#ff7a45] p-3 text-white shadow-[0_10px_22px_-12px_rgba(239,74,35,0.85)]"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/15 ring-1 ring-white/25">
                  <Cpu size={18} />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/70">
                    {actions.builder.caption}
                  </span>
                  <span className="text-[12.5px] font-extrabold">{actions.builder.label}</span>
                </span>
              </SmartLink>
            )}

            <div className="my-4 h-px bg-ink-100" />
            {visibleTopLinks.filter((link) => !/hotline/i.test(link.label)).length > 0 && (
              <ul className="mb-2 space-y-1">
                {visibleTopLinks
                  .filter((link) => !/hotline/i.test(link.label))
                  .map((link) => (
                    <li key={link.id}>
                      <SmartLink
                        href={link.href}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-lg px-2 py-2 text-[13px] font-semibold text-[#bd330b] hover:bg-[#fff4ed]"
                      >
                        {link.label}
                      </SmartLink>
                    </li>
                  ))}
              </ul>
            )}
            <ul className="space-y-1">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-2 py-2 text-[13px] font-medium text-ink-600 hover:bg-ink-50"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-ink-100 px-4 py-4">
            <p className="text-[10px] uppercase tracking-widest text-ink-400">Hotline</p>
            <a href={brand.supportPhoneHref} className="mt-0.5 block font-display text-lg font-bold text-ink-900">
              {brand.supportPhone}
            </a>
            <p className="text-[11px] text-ink-400">{brand.hours.compact}</p>
            <p className="text-[11px] text-ink-400">{brand.hours.closedNote}</p>
            <a
              href={`mailto:${brand.supportEmail}`}
              className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-500 transition hover:text-[#bd330b]"
            >
              <Mail size={11} className="text-[#ef4a23]" />
              {brand.supportEmail}
            </a>
          </div>
        </aside>
      </div>

      <CartDrawer />
    </>
  );
}
