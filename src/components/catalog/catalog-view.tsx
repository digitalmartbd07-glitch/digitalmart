"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Filter, RotateCcw, SearchX, SlidersHorizontal, Star, X } from "lucide-react";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";
import { ProductCard } from "@/components/product-card";
import { useCatalog } from "@/components/catalog-provider";
import type { CatalogProduct } from "@/lib/catalog";
import { brandName, brands, categories, categoryName, discountPercent, products } from "@/lib/data";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "popular", label: "Most popular" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "discount", label: "Biggest discount" },
];

const priceRanges = [
  { label: "Under ৳10,000", min: 0, max: 10000 },
  { label: "৳10,000 – ৳30,000", min: 10000, max: 30000 },
  { label: "৳30,000 – ৳60,000", min: 30000, max: 60000 },
  { label: "৳60,000 – ৳100,000", min: 60000, max: 100000 },
  { label: "Over ৳100,000", min: 100000, max: 9999999 },
];

type Scope = { category?: string; brand?: string; query?: string };

export function CatalogView({
  scope,
  title,
  eyebrow,
  description,
  breadcrumbs,
  gradient,
  subcategories,
}: {
  scope: Scope;
  title: string;
  eyebrow?: string;
  description?: string;
  breadcrumbs: Crumb[];
  gradient?: string;
  subcategories?: { slug: string; name: string; children?: { slug: string; name: string }[] }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { mounted: catalogReady, products: catalogProducts, categories: catalogTree } = useCatalog();
  const [mobileFilters, setMobileFilters] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);

  const brandParam = params.get("brand") ?? "";
  const subParam = params.get("sub") ?? "";
  const childParam = params.get("child") ?? "";
  const catParam = params.get("category") ?? "";
  const minParam = params.get("min") ?? "";
  const maxParam = params.get("max") ?? "";
  const ratingParam = params.get("rating") ?? "";
  const stockParam = params.get("stock") ?? "";
  const dealParam = params.get("deal") ?? "";
  const tagParam = params.get("tag") ?? "";
  const sort = params.get("sort") ?? "featured";
  const page = Math.max(1, Number(params.get("page") ?? "1") || 1);

  const [priceMin, setPriceMin] = useState(minParam);
  const [priceMax, setPriceMax] = useState(maxParam);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keep price inputs in sync with browser navigation
    setPriceMin(minParam);
    setPriceMax(maxParam);
  }, [minParam, maxParam]);

  useEffect(() => {
    document.body.style.overflow = mobileFilters ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileFilters]);

  const update = (key: string, value: string | null, resetPage = true) => {
    const next = new URLSearchParams(params.toString());
    if (!value) next.delete(key);
    else next.set(key, value);
    if (resetPage && key !== "page") next.delete("page");
    const queryString = next.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  };

  const toggleMulti = (key: string, value: string) => {
    const current = new Set((params.get(key) ?? "").split(",").filter(Boolean));
    if (current.has(value)) current.delete(value);
    else current.add(value);
    update(key, Array.from(current).join(",") || null);
  };

  const source = useMemo(
    () => (catalogReady ? catalogProducts.filter((product) => product.active) : products),
    [catalogReady, catalogProducts]
  );
  const categoryLabel = (slug: string) =>
    catalogTree.find((category) => category.slug === slug)?.name ?? categoryName(slug);

  const scoped = useMemo(() => {
    let list: (typeof products)[number][] = source;
    if (scope.category) list = list.filter((product) => product.category === scope.category);
    if (scope.brand) list = list.filter((product) => product.brand === scope.brand);
    if (scope.query) {
      const q = scope.query.toLowerCase();
      list = list.filter((product) =>
        [product.name, product.sku, brandName(product.brand), categoryLabel(product.category), ...(product.tags ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- categoryLabel only reads catalogTree which is listed
  }, [scope.category, scope.brand, scope.query, source, catalogTree]);

  const filtered = useMemo(() => {
    const brandSet = new Set(brandParam.split(",").filter(Boolean));
    const subSet = new Set(subParam.split(",").filter(Boolean));
    const min = minParam ? Number(minParam) : undefined;
    const max = maxParam ? Number(maxParam) : undefined;
    const minRating = ratingParam ? Number(ratingParam) : 0;

    const list = scoped.filter((product) => {
      if (brandSet.size && !brandSet.has(product.brand)) return false;
      const subSlug = (product as CatalogProduct).subSlug ?? product.subcategory ?? "";
      const childSlug = (product as CatalogProduct).childSlug ?? "";
      if (subSet.size && !subSet.has(subSlug)) return false;
      if (childParam && childSlug !== childParam) return false;
      if (catParam && product.category !== catParam) return false;
      if (min !== undefined && product.price < min) return false;
      if (max !== undefined && product.price > max) return false;
      if (minRating && product.rating < minRating) return false;
      if (stockParam === "1" && product.stock <= 0) return false;
      if (dealParam === "1" && !product.oldPrice) return false;
      if (tagParam && !(product.tags ?? []).includes(tagParam) && product.category !== tagParam) return false;
      return true;
    });

    const sorted = [...list];
    switch (sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case "popular":
        sorted.sort((a, b) => b.sold - a.sold);
        break;
      case "newest":
        sorted.sort((a, b) => Number(b.badge === "new") - Number(a.badge === "new") || b.id.localeCompare(a.id));
        break;
      case "discount":
        sorted.sort((a, b) => discountPercent(b) - discountPercent(a));
        break;
      default:
        sorted.sort(
          (a, b) =>
            Number(b.badge === "featured") - Number(a.badge === "featured") ||
            b.rating * b.reviewCount - a.rating * a.reviewCount
        );
    }
    return sorted;
  }, [scoped, brandParam, subParam, childParam, catParam, minParam, maxParam, ratingParam, stockParam, dealParam, tagParam, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const brandFacet = useMemo(() => {
    const map = new Map<string, number>();
    scoped.forEach((product) => map.set(product.brand, (map.get(product.brand) ?? 0) + 1));
    return brands
      .filter((brand) => map.has(brand.slug))
      .map((brand) => ({ ...brand, count: map.get(brand.slug) ?? 0 }))
      .sort((a, b) => b.count - a.count);
  }, [scoped]);

  const categoryFacet = useMemo(() => {
    const map = new Map<string, number>();
    scoped.forEach((product) => map.set(product.category, (map.get(product.category) ?? 0) + 1));
    const nodes = catalogReady
      ? catalogTree.filter((category) => !category.parentId && category.visible).map((category) => ({
          slug: category.slug,
          name: category.name,
        }))
      : categories.map((category) => ({ slug: category.slug, name: category.name }));
    return nodes
      .filter((category) => map.has(category.slug))
      .map((category) => ({ ...category, count: map.get(category.slug) ?? 0 }));
  }, [scoped, catalogReady, catalogTree]);

  const selectedBrands = brandParam.split(",").filter(Boolean);
  const selectedSubs = subParam.split(",").filter(Boolean);
  const activeCount =
    selectedBrands.length +
    selectedSubs.length +
    (catParam ? 1 : 0) +
    (childParam ? 1 : 0) +
    (minParam || maxParam ? 1 : 0) +
    (ratingParam ? 1 : 0) +
    (stockParam ? 1 : 0) +
    (dealParam ? 1 : 0) +
    (tagParam ? 1 : 0);

  const clearAll = () => {
    const next = new URLSearchParams();
    if (sort !== "featured") next.set("sort", sort);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const applyPrice = () => {
    const next = new URLSearchParams(params.toString());
    if (priceMin) next.set("min", priceMin);
    else next.delete("min");
    if (priceMax) next.set("max", priceMax);
    else next.delete("max");
    next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const clearPrice = () => {
    const next = new URLSearchParams(params.toString());
    next.delete("min");
    next.delete("max");
    next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-ink-800">
          <SlidersHorizontal size={14} /> Filters
          {activeCount > 0 && (
            <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[9px] font-bold text-white">{activeCount}</span>
          )}
        </p>
        {activeCount > 0 && (
          <button onClick={clearAll} className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-600 hover:text-brand-800">
            <RotateCcw size={11} /> Clear all
          </button>
        )}
      </div>

      {subcategories && subcategories.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-400">Type</p>
          <ul className="space-y-1">
            {subcategories.map((sub) => (
              <li key={sub.slug}>
                <button
                  onClick={() => toggleMulti("sub", sub.slug)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] transition",
                    selectedSubs.includes(sub.slug)
                      ? "bg-brand-50 font-semibold text-brand-700"
                      : "text-ink-600 hover:bg-ink-50"
                  )}
                >
                  <span
                    className={cn(
                      "grid h-3.5 w-3.5 place-items-center rounded border",
                      selectedSubs.includes(sub.slug) ? "border-brand-600 bg-brand-600" : "border-ink-300"
                    )}
                  >
                    {selectedSubs.includes(sub.slug) && (
                      <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 text-white" fill="none">
                        <path d="M2 6.5 4.5 9 10 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    )}
                  </span>
                  {sub.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!scope.category && (
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-400">Category</p>
          <ul className="max-h-48 space-y-0.5 overflow-y-auto pr-1">
            {categoryFacet.map((category) => (
              <li key={category.slug}>
                <button
                  onClick={() => {
                    const next = new URLSearchParams(params.toString());
                    if (catParam === category.slug) next.delete("category");
                    else next.set("category", category.slug);
                    next.delete("page");
                    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[11.5px] transition",
                    catParam === category.slug
                      ? "bg-brand-50 font-semibold text-brand-700"
                      : "text-ink-600 hover:bg-ink-50"
                  )}
                >
                  <span>{category.name}</span>
                  <span className="text-[9.5px] text-ink-400">{category.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {brandFacet.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-400">Brand</p>
          <ul className="space-y-0.5">
            {(showAllBrands ? brandFacet : brandFacet.slice(0, 7)).map((brand) => (
              <li key={brand.slug}>
                <button
                  onClick={() => toggleMulti("brand", brand.slug)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] text-ink-600 transition hover:bg-ink-50"
                >
                  <span
                    className={cn(
                      "grid h-3.5 w-3.5 place-items-center rounded border",
                      selectedBrands.includes(brand.slug) ? "border-brand-600 bg-brand-600" : "border-ink-300"
                    )}
                  >
                    {selectedBrands.includes(brand.slug) && (
                      <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 text-white" fill="none">
                        <path d="M2 6.5 4.5 9 10 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    )}
                  </span>
                  <span className="flex-1">{brand.name}</span>
                  <span className="text-[9.5px] text-ink-400">{brand.count}</span>
                </button>
              </li>
            ))}
          </ul>
          {brandFacet.length > 7 && (
            <button
              onClick={() => setShowAllBrands((value) => !value)}
              className="mt-1.5 px-2 text-[10.5px] font-semibold text-brand-600 hover:text-brand-800"
            >
              {showAllBrands ? "Show less" : `Show all ${brandFacet.length} brands`}
            </button>
          )}
        </div>
      )}

      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-400">Price (৳)</p>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            value={priceMin}
            onChange={(event) => setPriceMin(event.target.value)}
            placeholder="Min"
            className="field h-8 px-2 text-[11px]"
          />
          <span className="text-ink-300">–</span>
          <input
            type="number"
            min={0}
            value={priceMax}
            onChange={(event) => setPriceMax(event.target.value)}
            placeholder="Max"
            className="field h-8 px-2 text-[11px]"
          />
        </div>
        <button onClick={applyPrice} className="mt-1.5 w-full rounded-md bg-ink-900 py-1.5 text-[10.5px] font-semibold text-white hover:bg-ink-800">
          Apply price
        </button>
        <ul className="mt-2 space-y-0.5">
          {priceRanges.map((range) => (
            <li key={range.label}>
              <button
                onClick={() => {
                  const next = new URLSearchParams(params.toString());
                  if (minParam === String(range.min) && maxParam === String(range.max)) {
                    next.delete("min");
                    next.delete("max");
                  } else {
                    next.set("min", String(range.min));
                    next.set("max", String(range.max));
                  }
                  next.delete("page");
                  router.replace(`${pathname}?${next.toString()}`, { scroll: false });
                }}
                className={cn(
                  "w-full rounded-md px-2 py-1 text-left text-[11px] transition",
                  minParam === String(range.min) && maxParam === String(range.max)
                    ? "bg-brand-50 font-semibold text-brand-700"
                    : "text-ink-500 hover:bg-ink-50"
                )}
              >
                {range.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-400">Rating</p>
        {[4, 3].map((rating) => (
          <button
            key={rating}
            onClick={() => update("rating", ratingParam === String(rating) ? null : String(rating))}
            className={cn(
              "mb-1 flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[11.5px] transition",
              ratingParam === String(rating) ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-600 hover:bg-ink-50"
            )}
          >
            <span className="flex items-center gap-0.5">
              {Array.from({ length: rating }).map((_, index) => (
                <Star key={index} size={11} className="fill-amber-400 text-amber-400" />
              ))}
            </span>
            {rating} & up
          </button>
        ))}
      </div>

      <div className="space-y-1.5 border-t border-ink-100 pt-3">
        <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-ink-600">
          <input
            type="checkbox"
            checked={stockParam === "1"}
            onChange={(event) => update("stock", event.target.checked ? "1" : null)}
            className="h-3.5 w-3.5 accent-brand-600"
          />
          In stock only
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-ink-600">
          <input
            type="checkbox"
            checked={dealParam === "1"}
            onChange={(event) => update("deal", event.target.checked ? "1" : null)}
            className="h-3.5 w-3.5 accent-brand-600"
          />
          On discount only
        </label>
      </div>
    </div>
  );

  const gradientClass = gradient ?? "from-ink-950 via-ink-900 to-brand-900";

  return (
    <div className="container-page py-4 lg:py-6">
      <Breadcrumbs items={breadcrumbs} />

      <header
        className={`relative mt-3 overflow-hidden rounded-2xl bg-gradient-to-r ${gradientClass} px-5 py-6 sm:px-7`}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.1]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.45) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.45) 1px, transparent 1px)",
            backgroundSize: "30px 30px",
          }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            {eyebrow && (
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200">{eyebrow}</p>
            )}
            <h1 className="mt-1 font-display text-[26px] font-extrabold leading-tight tracking-tight text-white sm:text-[30px]">
              {title}
            </h1>
            {description && <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-white/60">{description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-semibold text-white/80">
            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
              {scoped.length} products
            </span>
            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
              Authentic warranty
            </span>
            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
              COD available
            </span>
          </div>
        </div>

        {subcategories && subcategories.length > 0 && (
          <div className="relative mt-4 flex flex-wrap gap-1.5">
            {subcategories.map((sub) => (
              <button
                key={sub.slug}
                onClick={() => toggleMulti("sub", sub.slug)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[10.5px] font-semibold transition",
                  selectedSubs.includes(sub.slug)
                    ? "bg-white text-ink-900"
                    : "border border-white/15 bg-white/5 text-white/75 hover:bg-white/10"
                )}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="mt-4 grid gap-4 lg:grid-cols-[236px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-[150px] max-h-[calc(100vh-170px)] overflow-y-auto rounded-2xl border border-ink-100 bg-white p-4">
            {filterPanel}
          </div>
        </aside>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMobileFilters(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 lg:hidden"
              >
                <Filter size={14} /> Filters
                {activeCount > 0 && (
                  <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[9px] text-white">{activeCount}</span>
                )}
              </button>
              <p className="text-[11.5px] text-ink-500">
                Showing{" "}
                <span className="font-bold text-ink-900">
                  {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filtered.length)}
                </span>{" "}
                of <span className="font-bold text-ink-900">{filtered.length}</span> results
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="hidden text-[11px] text-ink-400 sm:block">Sort by</label>
              <div className="relative">
                <select
                  value={sort}
                  onChange={(event) => update("sort", event.target.value === "featured" ? null : event.target.value)}
                  className="h-9 appearance-none rounded-lg border border-ink-200 bg-white py-0 pl-3 pr-8 text-[11.5px] font-semibold text-ink-700 outline-none focus:border-brand-500"
                  aria-label="Sort products"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
              </div>
            </div>
          </div>

          {activeCount > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              {selectedBrands.map((slug) => (
                <button
                  key={slug}
                  onClick={() => toggleMulti("brand", slug)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  {brandName(slug)} <X size={11} />
                </button>
              ))}
              {selectedSubs.map((slug) => (
                <button
                  key={slug}
                  onClick={() => toggleMulti("sub", slug)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  {subcategories?.find((sub) => sub.slug === slug)?.name ?? slug} <X size={11} />
                </button>
              ))}
              {childParam && (
                <button
                  onClick={() => update("child", null)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  {subcategories?.flatMap((sub) => sub.children ?? []).find((child) => child.slug === childParam)?.name ??
                    childParam}{" "}
                  <X size={11} />
                </button>
              )}
              {catParam && (
                <button
                  onClick={() => update("category", null)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  {categoryLabel(catParam)} <X size={11} />
                </button>
              )}
              {(minParam || maxParam) && (
                <button
                  onClick={clearPrice}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  ৳{minParam || "0"} – ৳{maxParam || "any"} <X size={11} />
                </button>
              )}
              {ratingParam && (
                <button
                  onClick={() => update("rating", null)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  {ratingParam}★ & up <X size={11} />
                </button>
              )}
              {stockParam && (
                <button
                  onClick={() => update("stock", null)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  In stock <X size={11} />
                </button>
              )}
              {dealParam && (
                <button
                  onClick={() => update("deal", null)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  On discount <X size={11} />
                </button>
              )}
              <button onClick={clearAll} className="text-[10.5px] font-semibold text-ink-400 underline hover:text-deal-500">
                Clear all
              </button>
            </div>
          )}

          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-16 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-ink-50 text-ink-400">
                <SearchX size={26} />
              </span>
              <p className="mt-3 font-display text-lg font-bold text-ink-900">No products match these filters</p>
              <p className="mt-1 max-w-sm text-[12px] text-ink-500">
                Try removing a filter or widening your price range.
              </p>
              <button onClick={clearAll} className="btn btn-primary mt-4">
                <RotateCcw size={14} /> Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-5 flex items-center justify-center gap-1" aria-label="Pagination">
              <button
                onClick={() => {
                  update("page", String(safePage - 1), false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                disabled={safePage === 1}
                className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11px] font-semibold text-ink-600 disabled:opacity-40"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }).map((_, index) => (
                <button
                  key={index}
                  onClick={() => {
                    update("page", String(index + 1), false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-current={safePage === index + 1}
                  className={cn(
                    "h-8 w-8 rounded-lg text-[11px] font-bold transition",
                    safePage === index + 1
                      ? "bg-brand-600 text-white"
                      : "border border-ink-200 bg-white text-ink-600 hover:border-brand-300"
                  )}
                >
                  {index + 1}
                </button>
              ))}
              <button
                onClick={() => {
                  update("page", String(safePage + 1), false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                disabled={safePage === totalPages}
                className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11px] font-semibold text-ink-600 disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}

          <div className="mt-5 rounded-xl border border-ink-100 bg-white px-4 py-3 text-[11px] leading-relaxed text-ink-400">
            <span className="font-semibold text-ink-600">Prices shown in BDT.</span> Delivery from ৳80 — Dhaka ৳80,
            outside Dhaka ৳120, express ৳250. Cash on delivery is available nationwide.
          </div>
        </section>
      </div>

      <div className={cn("fixed inset-0 z-[75] lg:hidden", mobileFilters ? "" : "pointer-events-none")}>
        <div
          onClick={() => setMobileFilters(false)}
          className={cn("absolute inset-0 bg-ink-950/50 transition-opacity", mobileFilters ? "opacity-100" : "opacity-0")}
        />
        <aside
          className={cn(
            "absolute left-0 top-0 flex h-full w-[88%] max-w-[330px] flex-col bg-white shadow-2xl transition-transform duration-300",
            mobileFilters ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3.5">
            <p className="font-display text-sm font-bold text-ink-900">Filters</p>
            <button
              onClick={() => setMobileFilters(false)}
              aria-label="Close filters"
              className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-ink-50"
            >
              <X size={17} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">{filterPanel}</div>
          <div className="border-t border-ink-100 p-3">
            <button onClick={() => setMobileFilters(false)} className="btn btn-primary w-full">
              Show {filtered.length} results
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <div className="container-page py-6">
      <div className="h-28 animate-pulse rounded-2xl bg-ink-100" />
      <div className="mt-4 grid gap-4 lg:grid-cols-[236px_1fr]">
        <div className="hidden h-80 animate-pulse rounded-2xl bg-ink-100 lg:block" />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
