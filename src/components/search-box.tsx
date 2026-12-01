"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Search, Shapes, X } from "lucide-react";
import { brandName, formatBDT, searchProducts } from "@/lib/data";
import { useCatalog } from "@/components/catalog-provider";
import { cn } from "@/lib/utils";

type ProductHit = {
  slug: string;
  name: string;
  brand: string;
  sku: string;
  price: number;
  image: string;
};

type CategoryHit = { slug: string; name: string; href: string; label: string };

export function SearchBox({
  autoFocus = false,
  onNavigate,
  showCategorySelect = false,
}: {
  autoFocus?: boolean;
  onNavigate?: () => void;
  showCategorySelect?: boolean;
}) {
  const router = useRouter();
  const { categories: catalogCategories, products: catalogProducts, brands: catalogBrands, mounted } = useCatalog();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scope, setScope] = useState("");
  const [tab, setTab] = useState<"products" | "categories">("products");
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = query.trim();

  const topCategories = useMemo(() => {
    if (!mounted) return [];
    return catalogCategories.filter((category) => !category.parentId && category.visible);
  }, [mounted, catalogCategories]);

  const brandLabel = useCallback(
    (slug: string) => catalogBrands.find((item) => item.slug === slug)?.name ?? brandName(slug),
    [catalogBrands]
  );

  const results = useMemo<ProductHit[]>(() => {
    if (trimmed.length < 2) return [];
    if (mounted) {
      const needle = trimmed.toLowerCase();
      return catalogProducts
        .filter((product) => product.active)
        .filter((product) => !scope || product.category === scope)
        .filter((product) =>
          `${product.name} ${brandLabel(product.brand)} ${product.brand} ${product.sku}`.toLowerCase().includes(needle)
        )
        .slice(0, 6)
        .map((product) => ({
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          sku: product.sku,
          price: product.price,
          image: product.images[0],
        }));
    }
    return searchProducts(trimmed)
      .slice(0, 6)
      .map((product) => ({
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        sku: product.sku,
        price: product.price,
        image: product.images[0],
      }));
  }, [trimmed, mounted, catalogProducts, scope, brandLabel]);

  const categoryHits = useMemo<CategoryHit[]>(() => {
    if (trimmed.length < 2 || !mounted) return [];
    const needle = trimmed.toLowerCase();
    const byId = new Map(catalogCategories.map((category) => [category.id, category]));
    return catalogCategories
      .filter((category) => category.visible && `${category.name} ${category.slug}`.toLowerCase().includes(needle))
      .slice(0, 6)
      .map((category) => {
        const parent = category.parentId ? byId.get(category.parentId) : null;
        return {
          slug: category.slug,
          name: category.name,
          href: parent ? `/category/${parent.slug}?sub=${category.slug}` : `/category/${category.slug}`,
          label: parent ? parent.name : "Category",
        };
      });
  }, [trimmed, mounted, catalogCategories]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const submit = (value: string) => {
    const q = value.trim();
    if (!q) return;
    setLoading(true);
    setOpen(false);
    onNavigate?.();
    router.push(`/search?q=${encodeURIComponent(q)}`);
    setTimeout(() => setLoading(false), 600);
  };

  const showDropdown = open && trimmed.length >= 2;
  const activeCount = tab === "categories" ? categoryHits.length : results.length;

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(query);
        }}
        className="flex h-11 w-full items-center gap-1.5 rounded-lg border border-white/10 bg-white p-1 pl-3 shadow-[0_6px_18px_rgba(0,0,0,0.28)] transition focus-within:ring-3 focus-within:ring-[#ef4a23]/30 lg:h-12 lg:pl-3.5"
        role="search"
      >
        {showCategorySelect && topCategories.length > 0 && (
          <div className="relative hidden shrink-0 items-center lg:flex">
            <select
              value={scope}
              onChange={(event) => setScope(event.target.value)}
              aria-label="Search within category"
              className="h-9 max-w-[138px] cursor-pointer appearance-none truncate bg-transparent pl-0.5 pr-6 text-[12px] font-semibold text-ink-600 outline-none"
            >
              <option value="">All categories</option>
              {topCategories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-ink-400" />
            <span className="ml-1 h-6 w-px bg-ink-200" />
          </div>
        )}

        <Search size={16} className="shrink-0 text-ink-400" />
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setTab("products");
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          placeholder="Search products, brands or categories…"
          aria-label="Search products"
          className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-ink-900 outline-none placeholder:text-ink-400 lg:text-[13.5px]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-400 hover:bg-ink-100"
          >
            <X size={14} />
          </button>
        )}
        <button
          type="submit"
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-gradient-to-r from-[#ef4a23] to-[#ff7a45] px-4 text-[12.5px] font-bold text-white transition hover:from-[#d63d18] hover:to-[#ef4a23] lg:px-5"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : null}
          Search
        </button>
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-[0_28px_60px_-24px_rgba(4,14,21,0.55)]">
          <div className="flex items-center gap-1 border-b border-ink-100 bg-ink-50/60 px-2 pt-2">
            {(
              [
                { key: "products", label: "Products", count: results.length },
                { key: "categories", label: "Categories", count: categoryHits.length },
              ] as const
            ).map((entry) => (
              <button
                key={entry.key}
                type="button"
                onClick={() => setTab(entry.key)}
                className={cn(
                  "relative -mb-px inline-flex items-center gap-1.5 rounded-t-lg border-b-2 px-3 py-2 text-[11.5px] font-bold transition",
                  tab === entry.key
                    ? "border-[#ef4a23] bg-white text-[#bd330b]"
                    : "border-transparent text-ink-500 hover:text-ink-800"
                )}
              >
                {entry.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[9px] font-bold",
                    tab === entry.key ? "bg-[#fff4ed] text-[#e4430f]" : "bg-ink-100 text-ink-400"
                  )}
                >
                  {entry.count}
                </span>
              </button>
            ))}
          </div>

          {activeCount === 0 ? (
            <div className="px-4 py-6 text-center text-[12.5px] text-ink-500">
              No {tab === "categories" ? "categories" : "products"} found for{" "}
              <span className="font-semibold text-ink-800">“{trimmed}”</span>
              {scope ? " in this category" : ""}
            </div>
          ) : tab === "categories" ? (
            <ul className="max-h-[340px] divide-y divide-ink-50 overflow-y-auto">
              {categoryHits.map((hit) => (
                <li key={`${hit.href}`}>
                  <Link
                    href={hit.href}
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      onNavigate?.();
                    }}
                    className="flex items-center gap-3 px-3.5 py-2.5 transition hover:bg-[#fff4ed]"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#fff4ed] text-[#ef4a23]">
                      <Shapes size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-ink-800">{hit.name}</span>
                      <span className="block text-[10.5px] uppercase tracking-wide text-ink-400">{hit.label}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="max-h-[340px] divide-y divide-ink-50 overflow-y-auto">
              {results.map((product) => (
                <li key={product.slug}>
                  <Link
                    href={`/product/${product.slug}`}
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      onNavigate?.();
                    }}
                    className="flex items-center gap-3 px-3.5 py-2.5 transition hover:bg-[#fff4ed]"
                  >
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-ink-100 bg-white">
                      <Image src={product.image} alt="" fill sizes="44px" className="object-contain p-1" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-ink-800">{product.name}</span>
                      <span className="block text-[10.5px] uppercase tracking-wide text-ink-400">
                        {brandLabel(product.brand)} · {product.sku}
                      </span>
                    </span>
                    <span className="shrink-0 text-[12px] font-bold text-ink-900">{formatBDT(product.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={() => submit(query)}
            className="flex w-full items-center justify-center gap-1 border-t border-ink-100 bg-ink-50/60 px-4 py-2.5 text-[12px] font-semibold text-[#bd330b] transition hover:bg-[#fff4ed]"
          >
            See all results for “{trimmed}”
          </button>
        </div>
      )}
    </div>
  );
}
