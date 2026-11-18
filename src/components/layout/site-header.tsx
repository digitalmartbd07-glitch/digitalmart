"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Camera,
  ChevronRight,
  Cpu,
  GitCompareArrows,
  Heart,
  Menu,
  Search,
  ShoppingCart,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { SearchBox } from "@/components/search-box";
import { CartDrawer } from "@/components/cart-drawer";
import { useStore } from "@/components/store-provider";
import { useSiteSettings } from "@/components/site-settings-provider";
import { brand } from "@/lib/brand";
import { brandName, categories as dataCategories, formatBDT, products } from "@/lib/data";
import { useCatalog } from "@/components/catalog-provider";
import { childCategories, type CatalogCategory, type CatalogProduct } from "@/lib/catalog";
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
type MegaChild = { slug: string; name: string; href: string; count: number };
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

function brandCounts(list: typeof products): MegaBrand[] {
  const counts = new Map<string, number>();
  list.forEach((product) => counts.set(product.brand, (counts.get(product.brand) ?? 0) + 1));
  return Array.from(counts, ([slug, count]) => ({ slug, name: brandName(slug), count })).sort(
    (a, b) => b.count - a.count
  );
}

function buildMega(href: string): MegaInfo | null {
  const match = href.match(/^\/category\/([^/?#]+)/);
  if (!match) return null;
  const category = dataCategories.find((item) => item.slug === match[1]);
  if (!category) return null;
  const inCategory = products.filter((product) => product.category === category.slug);
  return {
    slug: category.slug,
    name: category.name,
    tagline: category.tagline,
    href: `/category/${category.slug}`,
    total: inCategory.length,
    brands: brandCounts(inCategory),
    subcategories: category.subcategories.map((subcategory) => {
      const list = inCategory.filter((product) => product.subcategory === subcategory.slug);
      return {
        slug: subcategory.slug,
        name: subcategory.name,
        href: `/category/${category.slug}?sub=${subcategory.slug}`,
        count: list.length,
        brands: brandCounts(list),
        children: [],
      };
    }),
  };
}

function catalogBrands(list: CatalogProduct[]): MegaBrand[] {
  const counts = new Map<string, number>();
  list.forEach((product) => counts.set(product.brand, (counts.get(product.brand) ?? 0) + 1));
  return Array.from(counts, ([slug, count]) => ({ slug, name: brandName(slug), count })).sort(
    (a, b) => b.count - a.count
  );
}

function buildCatalogMega(main: CatalogCategory, tree: CatalogCategory[], catalogProducts: CatalogProduct[]): MegaInfo {
  const inMain = catalogProducts.filter((product) => product.active && product.category === main.slug);
  const subcategories = childCategories(tree, main.id)
    .filter((sub) => sub.visible)
    .map((sub) => {
      const subList = inMain.filter((product) => (product.subSlug || "") === sub.slug);
      const children = childCategories(tree, sub.id)
        .filter((child) => child.visible)
        .map((child) => ({
          slug: child.slug,
          name: child.name,
          href: `/category/${main.slug}?sub=${sub.slug}&child=${child.slug}`,
          count: subList.filter((product) => product.childSlug === child.slug).length,
        }));
      return {
        slug: sub.slug,
        name: sub.name,
        href: `/category/${main.slug}?sub=${sub.slug}`,
        count: subList.length,
        brands: catalogBrands(subList),
        children,
      };
    });
  return {
    slug: main.slug,
    name: main.name,
    tagline: dataCategories.find((category) => category.slug === main.slug)?.tagline ?? `Browse ${main.name}`,
    href: `/category/${main.slug}`,
    total: inMain.length,
    brands: catalogBrands(inMain),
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

export function SiteHeader() {
  const pathname = usePathname();
  const { mounted, cartCount, cartSubtotal, wishlist, compare, openCart } = useStore();
  const { mounted: catalogReady, categories: catalogTree, products: catalogProducts } = useCatalog();
  const { settings } = useSiteSettings();
  const { actions, marquee } = settings;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [openMega, setOpenMega] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close overlays after route navigation
    setMobileOpen(false);
    setMobileSearch(false);
    setOpenMega(null);
    setOpenSub(null);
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
  const showTopBar = marquee.enabled || visibleTopLinks.length > 0;
  const builderHref = actions.builder.href.trim() || "/builder";

  const navEntries = useMemo<NavEntry[]>(() => {
    if (!catalogReady) {
      return settings.nav
        .filter((item) => item.visible && item.label.trim())
        .map((item) => ({ id: item.id, label: item.label, href: item.href, mega: buildMega(item.href) }));
    }
    return catalogTree
      .filter((category) => !category.parentId && category.visible)
      .map((main) => ({
        id: main.id,
        label: main.name,
        href: `/category/${main.slug}`,
        mega: buildCatalogMega(main, catalogTree, catalogProducts),
      }));
  }, [catalogReady, catalogTree, catalogProducts, settings.nav]);

  const megaByNavId = useMemo(() => {
    const map = new Map<string, MegaInfo>();
    navEntries.forEach((entry) => {
      if (entry.mega) map.set(entry.id, entry.mega);
    });
    return map;
  }, [navEntries]);

  const activeMega = openMega ? megaByNavId.get(openMega) ?? null : null;
  const activeSub = activeMega?.subcategories.find((sub) => sub.slug === openSub) ?? activeMega?.subcategories[0] ?? null;

  const closeMega = () => {
    setOpenMega(null);
    setOpenSub(null);
  };

  return (
    <>
      {showTopBar && (
        <div className={cn("bg-brand-900 text-white", !marquee.enabled && "hidden lg:block")}>
          <div className="container-page flex h-9 items-center gap-3">
            {marquee.enabled && visibleMarquee.length > 0 ? (
              <>
                <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-brand-500/15 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-brand-300 sm:inline-flex">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400" />
                  Live
                </span>
                <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_18px,black_calc(100%-18px),transparent)]">
                  <div
                    className="flex w-max animate-marquee"
                    style={{ animationDuration: `${Math.max(8, marquee.speed)}s` }}
                  >
                    {[0, 1].map((copy) => (
                      <div
                        key={copy}
                        className="flex shrink-0 items-center gap-7 pr-7"
                        aria-hidden={copy === 1}
                      >
                        {visibleMarquee.map((item) => (
                          <span
                            key={`${copy}-${item.id}`}
                            className="inline-flex items-center gap-2 whitespace-nowrap text-[11.5px] font-medium text-white/85"
                          >
                            <span className="h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                            {item.text}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <span className="hidden items-center gap-2 text-[11.5px] font-semibold text-white/80 lg:flex">
                <Sparkles size={12} className="text-brand-400" />
                Genuine tech, delivered nationwide
              </span>
            )}

            {visibleTopLinks.length > 0 && (
              <div className="ml-auto hidden shrink-0 items-center gap-4 text-[11.5px] text-white/70 xl:flex">
                {visibleTopLinks.map((link) => (
                  <SmartLink
                    key={link.id}
                    href={link.href}
                    className={cn(
                      "transition hover:text-white",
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

      <header className="sticky top-0 z-50 border-b border-white/10 bg-gradient-to-r from-brand-900 via-brand-700 to-brand-600 shadow-[0_12px_30px_-20px_rgba(3,15,56,0.95)]">
        <div className="container-page flex h-[68px] items-center gap-2 sm:gap-3 lg:h-[84px] lg:gap-5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white/80 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <Menu size={22} />
          </button>

          <Logo dark compact className="shrink-0" />

          <div className="hidden min-w-0 flex-1 md:block lg:max-w-[600px]">
            <SearchBox />
          </div>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5 lg:gap-2">
            {actions.builder.visible && (
              <SmartLink
                href={builderHref}
                title={actions.builder.label}
                aria-label={actions.builder.label}
                className="builder-shine group relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-flame-400 via-flame-500 to-flame-600 px-0 text-white shadow-[0_10px_22px_-10px_rgba(214,18,31,0.9)] ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:shadow-[0_14px_26px_-10px_rgba(214,18,31,1)] sm:h-10 sm:w-auto sm:justify-start sm:gap-2.5 sm:px-3"
              >
                <span className="builder-icon relative grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/15 ring-1 ring-white/30">
                  <Cpu size={16} />
                  <Camera size={9} className="absolute -bottom-0.5 -right-0.5 rounded-[3px] bg-amber-400 p-[1px] text-ink-950" />
                </span>
                <span className="hidden flex-col pr-1 leading-tight xl:flex">
                  <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/75">
                    {actions.builder.caption}
                  </span>
                  <span className="text-[12px] font-extrabold">{actions.builder.label}</span>
                </span>
              </SmartLink>
            )}

            {actions.wishlist.visible && (
              <Link
                href="/wishlist"
                title={actions.wishlist.label}
                aria-label={actions.wishlist.label}
                className="relative hidden h-10 w-10 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 transition hover:-translate-y-0.5 hover:bg-white hover:text-flame-600 sm:grid"
              >
                <Heart size={19} />
                {mounted && wishlist.length > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full border-2 border-brand-700 bg-flame-500 px-0.5 text-[9px] font-bold text-white">
                    {wishlist.length}
                  </span>
                )}
              </Link>
            )}

            {actions.compare.visible && (
              <Link
                href="/compare"
                title={actions.compare.label}
                aria-label={actions.compare.label}
                className="relative hidden h-10 w-10 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 transition hover:-translate-y-0.5 hover:bg-white hover:text-amber-600 sm:grid"
              >
                <GitCompareArrows size={19} />
                {mounted && compare.length > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full border-2 border-brand-700 bg-amber-500 px-0.5 text-[9px] font-bold text-white">
                    {compare.length}
                  </span>
                )}
              </Link>
            )}

            {actions.cart.visible && (
              <button
                type="button"
                onClick={openCart}
                title={actions.cart.label}
                aria-label={actions.cart.label}
                className="group flex h-9 items-center gap-2 rounded-xl bg-white pl-0.5 pr-0.5 text-brand-700 shadow-[0_10px_22px_-12px_rgba(3,15,56,0.95)] ring-1 ring-white/30 transition hover:-translate-y-0.5 hover:shadow-[0_14px_26px_-12px_rgba(3,15,56,1)] sm:pl-1 sm:pr-1.5 lg:h-11 lg:gap-2.5 lg:pl-1.5 lg:pr-3"
              >
                <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-700 ring-1 ring-brand-100 sm:h-8 sm:w-8">
                  <ShoppingCart size={17} />
                  {mounted && cartCount > 0 && (
                    <span className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full border-2 border-white bg-flame-500 px-0.5 text-[9px] font-bold text-white">
                      {cartCount}
                    </span>
                  )}
                </span>
                <span className="hidden flex-col pr-0.5 text-left leading-tight lg:flex">
                  <span className="text-[9.5px] font-medium text-ink-500">{actions.cart.label}</span>
                  <span className="text-[12px] font-extrabold text-brand-800">{mounted ? formatBDT(cartSubtotal) : "৳0"}</span>
                </span>
              </button>
            )}

            {actions.account.visible && (
              <Link
                href="/account"
                title={actions.account.label}
                aria-label={actions.account.label}
                className="group flex items-center gap-2 rounded-xl p-0.5 transition hover:bg-white/10 lg:p-1 lg:pl-1 lg:pr-2"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 transition group-hover:bg-white group-hover:text-brand-700 lg:h-10 lg:w-10">
                  <User size={18} />
                </span>
                <span className="hidden flex-col leading-tight xl:flex">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/60">
                    {actions.account.caption}
                  </span>
                  <span className="text-[12.5px] font-bold text-white">{actions.account.label}</span>
                </span>
              </Link>
            )}

            {visibleExtras.map((extra) => (
              <SmartLink
                key={extra.id}
                href={extra.href}
                title={extra.label}
                aria-label={extra.label}
                className="hidden h-9 w-9 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 transition hover:-translate-y-0.5 hover:bg-white hover:text-brand-700 lg:grid lg:h-10 lg:w-10"
              >
                <Sparkles size={18} />
              </SmartLink>
            ))}

            <button
              type="button"
              onClick={() => setMobileSearch((value) => !value)}
              aria-label="Search"
              className="hidden h-9 w-9 place-items-center rounded-xl text-white/80 transition hover:bg-white/10 hover:text-white min-[380px]:grid md:hidden"
            >
              {mobileSearch ? <X size={20} /> : <Search size={20} />}
            </button>
          </div>
        </div>

        {mobileSearch && (
          <div className="border-t border-white/10 bg-brand-800 px-4 py-2.5 md:hidden">
            <SearchBox autoFocus onNavigate={() => setMobileSearch(false)} />
          </div>
        )}

        {navEntries.length > 0 && (
          <div
            className="relative hidden border-t border-ink-100 bg-white lg:block"
            onMouseLeave={closeMega}
          >
            <div className="container-page no-scrollbar overflow-x-auto">
              <nav className="mx-auto flex w-max min-w-full items-center justify-center gap-0.5 py-1.5">
                {navEntries.map((item) => {
                  const hasMega = Boolean(item.mega && item.mega.subcategories.length > 0);
                  return (
                    <div
                      key={item.id}
                      className="shrink-0"
                      onMouseEnter={() => {
                        if (!hasMega) return;
                        setOpenMega(item.id);
                        setOpenSub(null);
                      }}
                    >
                      <SmartLink
                        href={item.href}
                        title={hasMega ? `${item.label} — browse subcategories and brands` : item.label}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 text-[12px] font-semibold transition",
                          openMega === item.id
                            ? "bg-brand-50 text-brand-700 ring-1 ring-brand-100"
                            : isActive(item.href)
                              ? "bg-brand-700 text-white shadow-[0_6px_16px_-8px_rgba(0,38,175,0.9)]"
                              : "text-ink-600 hover:bg-brand-50 hover:text-brand-700"
                        )}
                      >
                        {item.label}
                        {hasMega && (
                          <ChevronRight
                            size={11}
                            className={cn(
                              "rotate-90 opacity-50 transition-transform duration-200",
                              openMega === item.id && "-rotate-90 opacity-100"
                            )}
                          />
                        )}
                      </SmartLink>
                    </div>
                  );
                })}
              </nav>
            </div>

            {activeMega && activeSub && (
              <div className="absolute inset-x-0 top-full z-[60] px-4 lg:px-6">
                <div className="animate-mega-in mx-auto max-w-[1272px] overflow-hidden rounded-b-2xl border border-t-0 border-ink-100 bg-white shadow-[0_28px_60px_-24px_rgba(11,18,36,0.35)]">
                  <div className="grid lg:grid-cols-[260px_minmax(0,1fr)]">
                    <div className="border-b border-ink-100 bg-gradient-to-b from-brand-50/70 via-brand-50/30 to-white p-4 lg:border-b-0 lg:border-r">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-brand-600">Shop {activeMega.name}</p>
                      <p className="mt-1.5 font-display text-[17px] font-extrabold leading-tight text-ink-900">
                        {activeMega.tagline}
                      </p>
                      <p className="mt-1 text-[10.5px] text-ink-500">
                        {activeMega.total} product{activeMega.total === 1 ? "" : "s"} · {activeMega.subcategories.length}{" "}
                        subcategories
                      </p>
                      <Link
                        href={activeMega.href}
                        title={`View all ${activeMega.name}`}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-500 px-3 py-2 text-[11px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(0,38,175,0.9)] transition hover:from-brand-800 hover:to-brand-600"
                      >
                        View all {activeMega.name}
                        <ArrowRight size={12} />
                      </Link>
                    </div>

                    <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,220px)_1fr]">
                      <div>
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-400">Subcategories</p>
                        <ul className="mt-2 space-y-0.5">
                          {activeMega.subcategories.map((sub) => (
                            <li key={sub.slug}>
                              <Link
                                href={sub.href}
                                title={`Shop ${sub.name} — hover to see brands`}
                                onMouseEnter={() => setOpenSub(sub.slug)}
                                onFocus={() => setOpenSub(sub.slug)}
                                className={cn(
                                  "group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition",
                                  activeSub.slug === sub.slug
                                    ? "bg-brand-50 text-brand-700"
                                    : "text-ink-700 hover:bg-ink-50 hover:text-brand-700"
                                )}
                              >
                                <span className="truncate">{sub.name}</span>
                                <span className="flex shrink-0 items-center gap-1.5">
                                  <span
                                    className={cn(
                                      "rounded-full px-1.5 py-0.5 text-[9px] font-bold",
                                      activeSub.slug === sub.slug ? "bg-white text-brand-600" : "bg-ink-100 text-ink-400"
                                    )}
                                  >
                                    {sub.count}
                                  </span>
                                  <ChevronRight
                                    size={12}
                                    className={cn(
                                      "transition-transform duration-200",
                                      activeSub.slug === sub.slug && "translate-x-0.5 text-brand-600"
                                    )}
                                  />
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div key={activeSub.slug} className="animate-mega-child-in rounded-xl border border-ink-100 bg-ink-50/40 p-3.5">
                        {activeSub.children.length > 0 && (
                          <div className="mb-3 border-b border-ink-200/70 pb-2.5">
                            <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-400">
                              Child categories
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {activeSub.children.map((child) => (
                                <Link
                                  key={child.slug}
                                  href={child.href}
                                  title={`Shop ${child.name}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 hover:shadow-sm"
                                >
                                  {child.name}
                                  <span className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[9px] font-bold text-ink-400">
                                    {child.count}
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-400">
                            {activeSub.name} brands
                          </p>
                          <Link
                            href={activeSub.href}
                            title={`Shop all ${activeSub.name}`}
                            className="inline-flex items-center gap-1 text-[10.5px] font-bold text-brand-600 hover:text-brand-800"
                          >
                            View all
                            <ArrowRight size={11} />
                          </Link>
                        </div>

                        {(activeSub.brands.length > 0 ? activeSub.brands : activeMega.brands).length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {(activeSub.brands.length > 0 ? activeSub.brands : activeMega.brands).map((brand) => (
                              <Link
                                key={brand.slug}
                                href={`${activeSub.href}&brand=${brand.slug}`}
                                title={`Shop ${brand.name} ${activeSub.name.toLowerCase()}`}
                                className="group inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 hover:shadow-sm"
                              >
                                {brand.name}
                                <span className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[9px] font-bold text-ink-400 transition group-hover:bg-white group-hover:text-brand-600">
                                  {brand.count}
                                </span>
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-[11px] leading-relaxed text-ink-500">
                            New stock is on the way. Browse the full category to see everything available today.
                          </p>
                        )}

                        <div className="mt-3 border-t border-ink-200/70 pt-2.5">
                          <Link
                            href={activeSub.href}
                            title={`Shop ${activeSub.name}`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-700 hover:text-brand-900"
                          >
                            Shop {activeSub.name}
                            <ArrowRight size={12} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {navEntries.length > 0 && (
          <div className="border-t border-brand-100 bg-brand-50 lg:hidden">
            <nav className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 py-2">
              {navEntries.map((item) => (
                <SmartLink
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
                    isActive(item.href)
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-brand-100 bg-white text-ink-600"
                  )}
                >
                  {item.label}
                </SmartLink>
              ))}
            </nav>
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
              {navEntries.map((item) => (
                <li key={item.id}>
                  <SmartLink
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-lg px-2 py-2 text-[13px] font-semibold text-ink-800 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {item.label}
                    <span className="text-[11px] text-ink-300">›</span>
                  </SmartLink>
                  {item.mega && item.mega.subcategories.length > 0 && (
                    <ul className="ml-3 space-y-0.5 border-l border-ink-100 pl-2">
                      {item.mega.subcategories.map((sub) => (
                        <li key={sub.slug}>
                          <SmartLink
                            href={sub.href}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[12px] font-medium text-ink-600 hover:bg-brand-50 hover:text-brand-700"
                          >
                            <span className="truncate">{sub.name}</span>
                            <span className="ml-2 shrink-0 text-[9.5px] font-bold text-ink-400">{sub.count}</span>
                          </SmartLink>
                          {sub.children.length > 0 && (
                            <ul className="ml-2.5 space-y-0.5 border-l border-ink-100 pl-2">
                              {sub.children.map((child) => (
                                <li key={child.slug}>
                                  <SmartLink
                                    href={child.href}
                                    onClick={() => setMobileOpen(false)}
                                    className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[11.5px] text-ink-500 hover:bg-brand-50 hover:text-brand-700"
                                  >
                                    <span className="truncate">{child.name}</span>
                                    <span className="ml-2 shrink-0 text-[9px] font-bold text-ink-400">{child.count}</span>
                                  </SmartLink>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>

            {actions.builder.visible && (
              <SmartLink
                href={builderHref}
                onClick={() => setMobileOpen(false)}
                className="mt-4 flex items-center gap-3 rounded-xl bg-gradient-to-r from-flame-400 via-flame-500 to-flame-600 p-3 text-white shadow-[0_10px_22px_-12px_rgba(214,18,31,0.95)]"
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
          </div>
        </aside>
      </div>

      <CartDrawer />
    </>
  );
}
