"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, GitCompareArrows, ShoppingCart, X } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { useStore } from "@/components/store-provider";
import { brandName, categoryName, formatBDT, getProduct } from "@/lib/data";

export default function ComparePage() {
  const { mounted, compare, toggleCompare, addToCart } = useStore();
  const items = compare.map((slug) => getProduct(slug)).filter((product) => product !== undefined);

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

  return (
    <div className="container-page py-4 lg:py-6">
      <Breadcrumbs items={[{ label: "Compare products" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">Compare products</h1>
          <p className="mt-1 text-[12px] text-ink-500">Side-by-side specs for up to 4 products. {mounted ? `${items.length}/4 selected.` : ""}</p>
        </div>
        {items.length > 0 && (
          <Link href="/products" className="btn btn-ghost">
            Add more products <ArrowRight size={14} />
          </Link>
        )}
      </div>

      {!mounted ? (
        <div className="mt-4 h-96 animate-pulse rounded-2xl bg-ink-100" />
      ) : items.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-16 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-500">
            <GitCompareArrows size={28} />
          </span>
          <p className="mt-4 font-display text-lg font-bold text-ink-900">Nothing to compare yet</p>
          <p className="mt-1 max-w-md text-[12px] text-ink-500">
            Open any product and tap “Compare” to line up specs, prices and warranty side by side.
          </p>
          <Link href="/products" className="btn btn-primary mt-4">
            Browse products <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-100 bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-[11.5px]">
            <thead>
              <tr>
                <th className="w-[150px] border-b border-r border-ink-100 bg-ink-50/60 p-3 align-bottom">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Product</span>
                </th>
                {items.map((product) => (
                  <th key={product.id} className="min-w-[190px] border-b border-ink-100 p-3 align-top">
                    <div className="relative">
                      <button
                        onClick={() => toggleCompare(product.slug)}
                        aria-label={`Remove ${product.name}`}
                        className="absolute right-0 top-0 grid h-6 w-6 place-items-center rounded-full bg-ink-50 text-ink-400 hover:bg-red-50 hover:text-deal-500"
                      >
                        <X size={12} />
                      </button>
                      <Link href={`/product/${product.slug}`} className="block">
                        <span className="relative mx-auto block h-24 w-24 overflow-hidden rounded-xl border border-ink-100 bg-white">
                          <Image src={product.images[0]} alt={product.name} fill sizes="96px" className="object-contain p-2" />
                        </span>
                        <span className="mt-2 block line-clamp-2 text-[11.5px] font-bold leading-snug text-ink-800 hover:text-brand-600">
                          {product.name}
                        </span>
                      </Link>
                      <p className="mt-1 font-display text-[14px] font-extrabold text-ink-900">{formatBDT(product.price)}</p>
                      <button
                        onClick={() => addToCart(product.slug)}
                        className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg bg-brand-600 text-[10.5px] font-semibold text-white hover:bg-brand-700"
                      >
                        <ShoppingCart size={12} /> Add to cart
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {baseRows.map((row, rowIndex) => (
                <tr key={row.label} className={rowIndex % 2 === 0 ? "bg-white" : "bg-ink-50/40"}>
                  <th scope="row" className="sticky left-0 border-b border-r border-ink-100 bg-inherit px-3 py-2.5 text-left font-semibold text-ink-500">
                    {row.label}
                  </th>
                  {items.map((product, index) => (
                    <td key={product.id} className="border-b border-ink-100 px-3 py-2.5 font-medium text-ink-800">
                      {row.value(index)}
                    </td>
                  ))}
                </tr>
              ))}
              {specLabels.map((label, rowIndex) => (
                <tr key={label} className={(rowIndex + baseRows.length) % 2 === 0 ? "bg-white" : "bg-ink-50/40"}>
                  <th scope="row" className="sticky left-0 border-b border-r border-ink-100 bg-inherit px-3 py-2.5 text-left font-semibold text-ink-500">
                    {label}
                  </th>
                  {items.map((product) => {
                    const spec = product.specs.find((item) => item.label === label);
                    return (
                      <td key={product.id} className="border-b border-ink-100 px-3 py-2.5 font-medium text-ink-800">
                        {spec?.value ?? <span className="inline-flex items-center gap-1 text-ink-300"><Check size={11} /> —</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
