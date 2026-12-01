"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, GitCompareArrows, Plus, ShoppingCart, Sparkles, Star, X } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { useCatalog } from "@/components/catalog-provider";
import { useStore } from "@/components/store-provider";
import { brandName, categoryName, formatBDT } from "@/lib/data";
import { cn } from "@/lib/utils";

export default function ComparePage() {
  const { mounted, compare, toggleCompare, addToCart } = useStore();
  const { products } = useCatalog();
  const items = compare
    .map((slug) => products.find((product) => product.slug === slug))
    .filter((product) => product !== undefined);

  const bestPrice = items.length > 1 ? Math.min(...items.map((product) => product.price)) : null;
  const bestRating = items.length > 1 ? Math.max(...items.map((product) => product.rating)) : null;

  const specLabels = Array.from(new Set(items.flatMap((product) => product.specs.map((spec) => spec.label))));

  const baseRows = [
    { label: "Price", value: (index: number) => formatBDT(items[index].price) },
    { label: "Brand", value: (index: number) => brandName(items[index].brand) },
    { label: "Category", value: (index: number) => categoryName(items[index].category) },
    { label: "Rating", value: (index: number) => `${items[index].rating.toFixed(1)} / 5 (${items[index].reviewCount})` },
    { label: "Availability", value: (index: number) => (items[index].stock > 0 ? `In stock (${items[index].stock})` : "Out of stock") },
    { label: "Warranty", value: (index: number) => items[index].warranty },
    { label: "SKU", value: (index: number) => items[index].sku },
  ];

  const recommended = products
    .filter((product) => product.active && !compare.includes(product.slug))
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
    .slice(0, 4);

  return (
    <div className="container-page py-4 lg:py-6">
      <Breadcrumbs items={[{ label: "Compare products" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">Compare products</h1>
          <p className="mt-1 text-[12px] text-ink-500">
            Side-by-side specs for up to 4 products.{mounted ? ` ${items.length}/4 selected.` : ""}
          </p>
        </div>
        {items.length > 0 && (
          <div className="flex gap-2">
            <Link href="/products" className="btn btn-ghost">
              Add more products <ArrowRight size={14} />
            </Link>
          </div>
        )}
      </div>

      {!mounted ? (
        <div className="mt-4 h-96 animate-pulse rounded-2xl bg-ink-100" />
      ) : items.length === 0 ? (
        <div className="auth-pop mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-14 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-500">
            <GitCompareArrows size={28} />
          </span>
          <p className="mt-4 font-display text-lg font-bold text-ink-900">Nothing to compare yet</p>
          <p className="mt-1 max-w-md text-[12px] text-ink-500">
            Open any product and tap “Compare” to line up specs, prices and warranty side by side — or start from the
            picks below.
          </p>
          <Link href="/products" className="btn btn-primary mt-4">
            Browse products <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 px-2.5 py-1 text-[10px] font-semibold text-ink-500">
              <GitCompareArrows size={11} /> {items.length}/4 selected
            </span>
            {bestPrice !== null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                <Sparkles size={11} /> Best price highlighted
              </span>
            )}
            {specLabels.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                Differing specs marked
              </span>
            )}
          </div>

          <div className="mt-3 overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-[0_16px_40px_-30px_rgba(11,18,36,0.35)]">
            <table className="w-full min-w-[680px] border-collapse text-left text-[11.5px]">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 w-[150px] border-b border-r border-ink-100 bg-ink-50/80 p-3 align-bottom backdrop-blur">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Product</span>
                  </th>
                  {items.map((product) => {
                    const isBestPrice = bestPrice !== null && product.price === bestPrice;
                    const isTopRated = bestRating !== null && product.rating === bestRating;
                    return (
                      <th key={product.id} className="min-w-[190px] border-b border-ink-100 p-3 align-top">
                        <div className="relative">
                          <button
                            onClick={() => toggleCompare(product.slug)}
                            aria-label={`Remove ${product.name}`}
                            className="absolute right-0 top-0 z-10 grid h-6 w-6 place-items-center rounded-full bg-ink-50 text-ink-400 transition hover:bg-red-50 hover:text-deal-500"
                          >
                            <X size={12} />
                          </button>
                          {(isBestPrice || isTopRated) && (
                            <div className="mb-1.5 flex flex-wrap gap-1 pr-6">
                              {isBestPrice && (
                                <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                                  Best price
                                </span>
                              )}
                              {isTopRated && (
                                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-950">
                                  Top rated
                                </span>
                              )}
                            </div>
                          )}
                          <Link href={`/product/${product.slug}`} className="block">
                            <span className="relative mx-auto block h-24 w-24 overflow-hidden rounded-xl border border-ink-100 bg-white">
                              <Image src={product.images[0]} alt={product.name} fill sizes="96px" className="object-contain p-2" />
                            </span>
                            <span className="mt-2 block line-clamp-2 text-[11.5px] font-bold leading-snug text-ink-800 hover:text-brand-600">
                              {product.name}
                            </span>
                          </Link>
                          <p className={cn("mt-1 font-display text-[14px] font-extrabold", isBestPrice ? "text-emerald-600" : "text-ink-900")}>
                            {formatBDT(product.price)}
                          </p>
                          <button
                            onClick={() => addToCart(product.slug)}
                            className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg bg-brand-600 text-[10.5px] font-semibold text-white transition hover:bg-brand-700"
                          >
                            <ShoppingCart size={12} /> Add to cart
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {baseRows.map((row, rowIndex) => (
                  <tr key={row.label} className={rowIndex % 2 === 0 ? "bg-white" : "bg-ink-50/40"}>
                    <th scope="row" className="sticky left-0 z-10 border-b border-r border-ink-100 bg-inherit px-3 py-2.5 text-left font-semibold text-ink-500">
                      {row.label}
                    </th>
                    {items.map((product, index) => {
                      const isBestPrice = row.label === "Price" && bestPrice !== null && product.price === bestPrice;
                      const isBestRating = row.label === "Rating" && bestRating !== null && product.rating === bestRating;
                      const outOfStock = row.label === "Availability" && product.stock <= 0;
                      return (
                        <td
                          key={product.id}
                          className={cn(
                            "border-b border-ink-100 px-3 py-2.5 font-medium text-ink-800",
                            isBestPrice && "bg-emerald-50/60 font-bold text-emerald-700",
                            isBestRating && "bg-amber-50/60 text-amber-800",
                            outOfStock && "font-semibold text-deal-500"
                          )}
                        >
                          <span className="inline-flex items-center gap-1">
                            {isBestRating && <Star size={11} className="fill-amber-400 text-amber-400" />}
                            {row.value(index)}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {specLabels.map((label, rowIndex) => {
                  const values = items.map((product) => product.specs.find((spec) => spec.label === label)?.value ?? "");
                  const differs = new Set(values.filter(Boolean)).size > 1;
                  return (
                    <tr
                      key={label}
                      className={cn(
                        (rowIndex + baseRows.length) % 2 === 0 ? "bg-white" : "bg-ink-50/40",
                        differs && "bg-amber-50/30"
                      )}
                    >
                      <th scope="row" className="sticky left-0 z-10 border-b border-r border-ink-100 bg-inherit px-3 py-2.5 text-left font-semibold text-ink-500">
                        <span className="inline-flex items-center gap-1.5">
                          {label}
                          {differs && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Values differ" />}
                        </span>
                      </th>
                      {items.map((product) => {
                        const spec = product.specs.find((item) => item.label === label);
                        return (
                          <td key={product.id} className="border-b border-ink-100 px-3 py-2.5 font-medium text-ink-800">
                            {spec?.value ?? (
                              <span className="inline-flex items-center gap-1 text-ink-300">
                                <Check size={11} /> —
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {recommended.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[16px] font-bold text-ink-900">Recommended comparisons</h2>
              <p className="mt-0.5 text-[11px] text-ink-500">
                Top-rated products you have not added yet — tap to compare instantly.
              </p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {recommended.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => toggleCompare(product.slug)}
                className="group flex items-center gap-3 rounded-xl border border-ink-100 bg-white p-3 text-left transition hover:border-brand-200 hover:shadow-[0_14px_30px_-24px_rgba(11,18,36,0.4)]"
              >
                <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-ink-100 bg-white">
                  <Image src={product.images[0]} alt={product.name} fill sizes="64px" className="object-contain p-1.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-bold text-ink-800">{product.name}</span>
                  <span className="mt-0.5 block text-[11px] font-semibold text-ink-900">{formatBDT(product.price)}</span>
                  <span className="mt-1 inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wide text-brand-600">
                    <Plus size={10} /> Compare
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
