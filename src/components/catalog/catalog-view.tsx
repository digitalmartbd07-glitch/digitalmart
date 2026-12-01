"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Filter, RotateCcw, SearchX, SlidersHorizontal, X } from "lucide-react";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";
import { ProductCard } from "@/components/product-card";
import { useCatalog } from "@/components/catalog-provider";
import type { CatalogCategory, CatalogProduct, StockStatus } from "@/lib/catalog";
import { brandName, brands as dataBrands, categories, categoryName, discountPercent, products } from "@/lib/data";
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
  { key: "0-10000", label: "Under ৳10,000" },
  { key: "10000-30000", label: "৳10,000 – ৳30,000" },
  { key: "30000-60000", label: "৳30,000 – ৳60,000" },
  { key: "60000-100000", label: "৳60,000 – ৳100,000" },
  { key: "100000-", label: "Over ৳100,000" },
];

const normalize = (text: string) => text.trim().toLowerCase();

const stockStatusOf = (product: { stock: number; stockStatus?: StockStatus }): StockStatus =>
  (product as CatalogProduct).stockStatus ?? (product.stock > 0 ? "in-stock" : "out-of-stock");

const priceKeyLabel = (key: string) => priceRanges.find((range) => range.key === key)?.label ?? key;

const inPriceRange = (price: number, key: string) => {
  const [minRaw, maxRaw] = key.split("-");
  const min = Number(minRaw) || 0;
  const max = maxRaw ? Number(maxRaw) : Number.POSITIVE_INFINITY;
  return price >= min && price <= max;
};

const attrParamKey = (id: string) => `attr.${id}`;

// Products saved before a category was re-created still hold the old id fragment
// ("desktop-pcs"); resolve both sides to the current catalogue slug so pages never
// go empty because of legacy ids.
function legacyCategoryKey(tree: CatalogCategory[], node: CatalogCategory) {
  const byId = new Map(tree.map((category) => [category.id, category]));
  let key = node.id.replace(/^cat-/, "");
  let parentId = node.parentId;
  while (parentId) {
    const parent = byId.get(parentId);
    if (!parent) break;
    const parentKey = parent.id.replace(/^cat-/, "");
    if (key.startsWith(`${parentKey}-`)) key = key.slice(parentKey.length + 1);
    parentId = parent.parentId;
  }
  return key;
}

function canonicalCategorySlug(tree: CatalogCategory[], value: string) {
  if (!value) return value;
  const direct = tree.find((category) => category.slug === value || category.id === value);
  if (direct) return direct.slug;
  for (const node of tree) {
    if (legacyCategoryKey(tree, node) === value || node.id.replace(/^cat-/, "") === value) return node.slug;
  }
  return value;
}

function FilterDropdown({
  label,
  count,
  open,
  onToggle,
  children,
}: {
  label: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-ink-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left transition hover:bg-ink-50"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[11.5px] font-bold text-ink-800">{label}</span>
          {count > 0 && (
            <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">
              {count}
            </span>
          )}
        </span>
        <ChevronDown size={14} className={cn("shrink-0 text-ink-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="border-t border-ink-100 px-2 py-2">{children}</div>}
    </div>
  );
}

function FilterOption({
  label,
  count,
  checked,
  onToggle,
}: {
  label: string;
  count?: number;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 transition hover:bg-ink-50">
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="h-3.5 w-3.5 shrink-0 accent-brand-600"
      />
      <span className={cn("min-w-0 flex-1 text-[11.5px] leading-snug", checked ? "font-semibold text-brand-700" : "text-ink-600")}>
        {label}
      </span>
      {count !== undefined && <span className="shrink-0 text-[9.5px] text-ink-400">{count}</span>}
    </label>
  );
}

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
  const paramString = params.toString();
  const {
    mounted: catalogReady,
    products: catalogProducts,
    categories: catalogTree,
    brands: catalogBrands,
    attributes: catalogAttributes,
  } = useCatalog();
  const brandLabel = useMemo(() => {
    const map = new Map(catalogBrands.map((item) => [item.slug, item.name]));
    return (slug: string) => map.get(slug) ?? brandName(slug);
  }, [catalogBrands]);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [openFilter, setOpenFilter] = useState<string | null>(null);
  const queryRef = useRef(paramString);

  useEffect(() => {
    queryRef.current = paramString;
  }, [paramString]);

  const brandParam = params.get("brand") ?? "";
  const subParam = params.get("sub") ?? "";
  const childParam = params.get("child") ?? "";
  const catParam = params.get("category") ?? "";
  const priceParam = params.get("price") ?? "";
  const ratingParam = params.get("rating") ?? "";
  const stockParam = params.get("stock") ?? "";
  const dealParam = params.get("deal") ?? "";
  const tagParam = params.get("tag") ?? "";
  const sort = params.get("sort") ?? "featured";
  const page = Math.max(1, Number(params.get("page") ?? "1") || 1);

  const attrSelections = useMemo(() => {
    const result: { id: string; name: string; values: Set<string> }[] = [];
    const seen = new Set<string>();
    params.forEach((_, key) => {
      if (!key.startsWith("attr.") || seen.has(key)) return;
      seen.add(key);
      const id = key.slice(5);
      const attribute = catalogAttributes.find((item) => item.id === id);
      if (!attribute) return;
      const values = new Set(params.getAll(key).map((value) => value.trim()).filter(Boolean));
      if (values.size > 0) result.push({ id, name: normalize(attribute.name), values });
    });
    return result;
  }, [params, catalogAttributes]);

  const attributeChips = useMemo(
    () =>
      attrSelections.flatMap((selection) => {
        const name = catalogAttributes.find((attribute) => attribute.id === selection.id)?.name ?? selection.id;
        return [...selection.values].map((value) => ({ id: selection.id, name, value }));
      }),
    [attrSelections, catalogAttributes]
  );

  useEffect(() => {
    document.body.style.overflow = mobileFilters ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileFilters]);

  const commit = (mutate: (next: URLSearchParams) => void, resetPage = true) => {
    const next = new URLSearchParams(queryRef.current);
    mutate(next);
    if (resetPage) next.delete("page");
    const queryString = next.toString();
    queryRef.current = queryString;
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  };

  const update = (key: string, value: string | null, resetPage = true) => {
    commit((next) => {
      if (!value) next.delete(key);
      else next.set(key, value);
    }, resetPage && key !== "page");
  };

  const toggleMulti = (key: string, value: string) => {
    commit((next) => {
      const current = new Set((next.get(key) ?? "").split(",").filter(Boolean));
      if (current.has(value)) current.delete(value);
      else current.add(value);
      if (current.size > 0) next.set(key, Array.from(current).join(","));
      else next.delete(key);
    });
  };

  const toggleAttr = (id: string, value: string) => {
    commit((next) => {
      const key = attrParamKey(id);
      const current = next.getAll(key);
      next.delete(key);
      const remaining = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
      remaining.forEach((item) => next.append(key, item));
    });
  };

  const source = useMemo(
    () => (catalogReady ? catalogProducts.filter((product) => product.active) : products),
    [catalogReady, catalogProducts]
  );
  const categoryLabel = (slug: string) =>
    catalogTree.find((category) => category.slug === slug)?.name ?? categoryName(slug);

  const scoped = useMemo(() => {
    let list: (typeof products)[number][] = source;
    if (scope.category) {
      const wanted = canonicalCategorySlug(catalogTree, scope.category);
      list = list.filter((product) => canonicalCategorySlug(catalogTree, product.category) === wanted);
    }
    if (scope.brand) list = list.filter((product) => product.brand === scope.brand);
    if (scope.query) {
      const q = scope.query.toLowerCase();
      list = list.filter((product) =>
        [product.name, product.sku, brandLabel(product.brand), categoryLabel(product.category), ...(product.tags ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- categoryLabel only reads catalogTree which is listed
  }, [scope.category, scope.brand, scope.query, source, catalogTree]);

  const priceKeys = useMemo(() => priceParam.split(",").filter(Boolean), [priceParam]);
  const ratingValues = useMemo(
    () => ratingParam.split(",").map(Number).filter((value) => Number.isFinite(value) && value > 0),
    [ratingParam]
  );

  const filtered = useMemo(() => {
    const brandSet = new Set(brandParam.split(",").filter(Boolean));
    const subSet = new Set(subParam.split(",").filter(Boolean).map((value) => canonicalCategorySlug(catalogTree, value)));
    const childTarget = childParam ? canonicalCategorySlug(catalogTree, childParam) : "";
    const minRating = ratingValues.length ? Math.min(...ratingValues) : 0;

    const list = scoped.filter((product) => {
      if (brandSet.size && !brandSet.has(product.brand)) return false;
      const subSlug = (product as CatalogProduct).subSlug ?? product.subcategory ?? "";
      const childSlug = (product as CatalogProduct).childSlug ?? "";
      if (subSet.size && !subSet.has(canonicalCategorySlug(catalogTree, subSlug))) return false;
      if (childTarget && canonicalCategorySlug(catalogTree, childSlug) !== childTarget) return false;
      if (catParam && canonicalCategorySlug(catalogTree, product.category) !== canonicalCategorySlug(catalogTree, catParam)) return false;
      if (priceKeys.length && !priceKeys.some((key) => inPriceRange(product.price, key))) return false;
      const status = stockStatusOf(product);
      if (stockParam === "1" && status === "out-of-stock") return false;
      if (minRating && product.rating < minRating) return false;
      if (dealParam === "1" && !product.oldPrice) return false;
      if (tagParam && !(product.tags ?? []).includes(tagParam) && product.category !== tagParam) return false;
      for (const selection of attrSelections) {
        const specs = (product as CatalogProduct).adminSpecs ?? [];
        const matches = specs.some(
          (spec) => normalize(spec.name) === selection.name && selection.values.has(spec.value.trim())
        );
        if (!matches) return false;
      }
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
  }, [scoped, brandParam, subParam, childParam, catParam, priceKeys, ratingValues, stockParam, dealParam, tagParam, sort, attrSelections, catalogTree]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const brandFacet = useMemo(() => {
    const map = new Map<string, number>();
    scoped.forEach((product) => map.set(product.brand, (map.get(product.brand) ?? 0) + 1));
    const meta = catalogReady ? catalogBrands.filter((brand) => brand.visible) : dataBrands;
    return meta
      .filter((brand) => map.has(brand.slug))
      .map((brand) => ({ ...brand, count: map.get(brand.slug) ?? 0 }))
      .sort((a, b) => b.count - a.count);
  }, [scoped, catalogReady, catalogBrands]);

  const categoryFacet = useMemo(() => {
    const map = new Map<string, number>();
    scoped.forEach((product) => {
      const slug = canonicalCategorySlug(catalogTree, product.category);
      map.set(slug, (map.get(slug) ?? 0) + 1);
    });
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

  const attributeFacet = useMemo(() => {
    const facets: { id: string; name: string; values: { value: string; count: number }[] }[] = [];
    for (const attribute of catalogAttributes) {
      const target = normalize(attribute.name);
      const counts = new Map<string, number>();
      for (const product of scoped) {
        const specs = (product as CatalogProduct).adminSpecs ?? [];
        const spec = specs.find((item) => normalize(item.name) === target);
        const value = spec?.value.trim();
        if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
      }
      if (counts.size === 0) continue;
      const known = attribute.values.filter((value) => counts.has(value));
      const extra = [...counts.keys()].filter((value) => !known.includes(value));
      facets.push({
        id: attribute.id,
        name: attribute.name,
        values: [...known, ...extra].map((value) => ({ value, count: counts.get(value) ?? 0 })),
      });
    }
    return facets;
  }, [scoped, catalogAttributes]);

  const selectedBrands = brandParam.split(",").filter(Boolean);
  const selectedSubs = subParam.split(",").filter(Boolean);
  const selectedAttrCount = attrSelections.reduce((total, selection) => total + selection.values.size, 0);
  const activeCount =
    selectedBrands.length +
    selectedSubs.length +
    (catParam ? 1 : 0) +
    (childParam ? 1 : 0) +
    priceKeys.length +
    ratingValues.length +
    (stockParam ? 1 : 0) +
    (dealParam ? 1 : 0) +
    (tagParam ? 1 : 0) +
    selectedAttrCount;

  const clearAll = () => {
    const qs = sort !== "featured" ? `sort=${encodeURIComponent(sort)}` : "";
    queryRef.current = qs;
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filterPanel = (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between pb-1">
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

      <FilterDropdown
        label="Price & Availability"
        count={priceKeys.length + (stockParam ? 1 : 0) + (dealParam ? 1 : 0)}
        open={openFilter === "price"}
        onToggle={() => setOpenFilter((current) => (current === "price" ? null : "price"))}
      >
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">Price (৳)</p>
        {priceRanges.map((range) => (
          <FilterOption
            key={range.key}
            label={range.label}
            checked={priceKeys.includes(range.key)}
            onToggle={() => toggleMulti("price", range.key)}
          />
        ))}
        <div className="mt-2 space-y-0.5 border-t border-ink-100 pt-1.5">
          <FilterOption
            label="Exclude out of stock"
            checked={stockParam === "1"}
            onToggle={() => update("stock", stockParam === "1" ? null : "1")}
          />
          <FilterOption
            label="On discount only"
            checked={dealParam === "1"}
            onToggle={() => update("deal", dealParam === "1" ? null : "1")}
          />
        </div>
      </FilterDropdown>

      {attributeFacet.map((attribute) => {
        const selected = attrSelections.find((selection) => selection.id === attribute.id)?.values;
        return (
          <FilterDropdown
            key={attribute.id}
            label={attribute.name}
            count={selected?.size ?? 0}
            open={openFilter === attribute.id}
            onToggle={() => setOpenFilter((current) => (current === attribute.id ? null : attribute.id))}
          >
            <div className="max-h-56 overflow-y-auto pr-0.5">
              {attribute.values.map((option) => (
                <FilterOption
                  key={option.value}
                  label={option.value}
                  count={option.count}
                  checked={selected?.has(option.value) ?? false}
                  onToggle={() => toggleAttr(attribute.id, option.value)}
                />
              ))}
            </div>
          </FilterDropdown>
        );
      })}

      {brandFacet.length > 0 && (
        <FilterDropdown
          label="Brand"
          count={selectedBrands.length}
          open={openFilter === "brand"}
          onToggle={() => setOpenFilter((current) => (current === "brand" ? null : "brand"))}
        >
          <div className="max-h-56 overflow-y-auto pr-0.5">
            {brandFacet.map((brand) => (
              <FilterOption
                key={brand.slug}
                label={brand.name}
                count={brand.count}
                checked={selectedBrands.includes(brand.slug)}
                onToggle={() => toggleMulti("brand", brand.slug)}
              />
            ))}
          </div>
        </FilterDropdown>
      )}

      {!scope.category && categoryFacet.length > 0 && (
        <FilterDropdown
          label="Category"
          count={catParam ? 1 : 0}
          open={openFilter === "category"}
          onToggle={() => setOpenFilter((current) => (current === "category" ? null : "category"))}
        >
          <div className="max-h-56 overflow-y-auto pr-0.5">
            {categoryFacet.map((category) => (
              <FilterOption
                key={category.slug}
                label={category.name}
                count={category.count}
                checked={catParam === category.slug}
                onToggle={() => update("category", catParam === category.slug ? null : category.slug)}
              />
            ))}
          </div>
        </FilterDropdown>
      )}

      <FilterDropdown
        label="Rating"
        count={ratingValues.length}
        open={openFilter === "rating"}
        onToggle={() => setOpenFilter((current) => (current === "rating" ? null : "rating"))}
      >
        {[4, 3].map((rating) => (
          <FilterOption
            key={rating}
            label={`${rating}★ & up`}
            checked={ratingValues.includes(rating)}
            onToggle={() => toggleMulti("rating", String(rating))}
          />
        ))}
      </FilterDropdown>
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
                  {brandLabel(slug)} <X size={11} />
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
              {priceKeys.map((key) => (
                <button
                  key={key}
                  onClick={() => toggleMulti("price", key)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  {priceKeyLabel(key)} <X size={11} />
                </button>
              ))}
              {attributeChips.map((chip) => (
                <button
                  key={`${chip.id}-${chip.value}`}
                  onClick={() => toggleAttr(chip.id, chip.value)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  {chip.name}: {chip.value} <X size={11} />
                </button>
              ))}
              {ratingValues.map((rating) => (
                <button
                  key={rating}
                  onClick={() => toggleMulti("rating", String(rating))}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  {rating}★ & up <X size={11} />
                </button>
              ))}
              {stockParam && (
                <button
                  onClick={() => update("stock", null)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700"
                >
                  Exclude out of stock <X size={11} />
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
