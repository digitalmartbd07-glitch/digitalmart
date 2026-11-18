"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus, ShoppingBag } from "lucide-react";
import { formatBDT } from "@/lib/data";
import { useStore } from "@/components/store-provider";
import type { Product } from "@/lib/types";

export function FrequentlyBought({ product, extras }: { product: Product; extras: Product[] }) {
  const { addToCart, openCart, notify } = useStore();
  const bundle = [product, ...extras];
  const total = bundle.reduce((sum, item) => sum + item.price, 0);

  return (
    <section className="rounded-2xl border border-ink-100 bg-white p-4 sm:p-5">
      <div className="mb-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Bundle & save</p>
        <h2 className="font-display text-[19px] font-extrabold tracking-tight text-ink-900">Frequently bought together</h2>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {bundle.map((item, index) => (
            <div key={item.id} className="flex items-center gap-2">
              {index > 0 && (
                <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-100 text-ink-500">
                  <Plus size={12} />
                </span>
              )}
              <Link
                href={`/product/${item.slug}`}
                className="flex w-[150px] flex-col rounded-xl border border-ink-100 bg-white p-2 transition hover:border-brand-200"
              >
                <span className="relative mx-auto h-16 w-16 overflow-hidden">
                  <Image src={item.images[0]} alt={item.name} fill sizes="64px" className="object-contain" />
                </span>
                <span className="mt-1.5 line-clamp-2 text-[10.5px] font-semibold leading-snug text-ink-700">
                  {item.name}
                </span>
                <span className="mt-1 text-[11px] font-bold text-ink-900">{formatBDT(item.price)}</span>
              </Link>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-ink-50 px-4 py-3 lg:w-[240px] lg:flex-col lg:items-stretch">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-ink-400">Bundle total</p>
            <p className="font-display text-xl font-extrabold text-ink-900">{formatBDT(total)}</p>
          </div>
          <button
            onClick={() => {
              bundle.forEach((item) => addToCart(item.slug, 1, false));
              notify(`${bundle.length} items added to cart`);
              openCart();
            }}
            className="btn btn-primary"
          >
            <ShoppingBag size={15} /> Add all
          </button>
        </div>
      </div>
    </section>
  );
}
