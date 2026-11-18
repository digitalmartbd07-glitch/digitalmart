"use client";

import Image from "next/image";
import Link from "next/link";
import { GitCompareArrows, Heart, ShoppingCart } from "lucide-react";
import { brandName, discountPercent, formatBDT } from "@/lib/data";
import { useStore } from "@/components/store-provider";
import { Rating } from "@/components/ui/rating";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const { addToCart, toggleWishlist, toggleCompare, wishlist, compare, mounted } = useStore();
  const saved = mounted && wishlist.includes(product.slug);
  const comparing = mounted && compare.includes(product.slug);
  const discount = discountPercent(product);
  const lowStock = product.stock <= 6;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-[0_18px_45px_-20px_rgba(11,18,36,0.35)]",
        className
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-gradient-to-b from-white to-ink-50/40">
        <Link href={`/product/${product.slug}`} className="absolute inset-0" aria-label={product.name}>
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-contain p-4 transition duration-500 group-hover:scale-[1.06]"
          />
        </Link>

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {discount > 0 && (
            <span className="rounded-md bg-deal-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
              -{discount}%
            </span>
          )}
          {product.badge === "new" && (
            <span className="rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              New
            </span>
          )}
          {product.badge === "hot" && (
            <span className="rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              Hot
            </span>
          )}
        </div>

        <div className="absolute right-2.5 top-2.5 flex flex-col gap-1.5 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={() => toggleWishlist(product.slug)}
            aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={saved}
            className={cn(
              "grid h-8 w-8 place-items-center rounded-full border bg-white/95 shadow-sm backdrop-blur transition hover:bg-white",
              saved ? "border-deal-500 text-deal-500" : "border-ink-100 text-ink-400 hover:text-deal-500"
            )}
          >
            <Heart size={15} className={saved ? "fill-deal-500" : ""} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product.slug)}
            aria-label={comparing ? "Remove from compare" : "Add to compare"}
            aria-pressed={comparing}
            className={cn(
              "grid h-8 w-8 place-items-center rounded-full border bg-white/95 shadow-sm backdrop-blur transition hover:bg-white",
              comparing ? "border-brand-500 text-brand-600" : "border-ink-100 text-ink-400 hover:text-brand-600"
            )}
          >
            <GitCompareArrows size={15} />
          </button>
        </div>

        {product.stock === 0 && (
          <div className="absolute inset-0 grid place-items-center bg-white/70">
            <span className="rounded-full bg-ink-900 px-3 py-1 text-xs font-semibold text-white">Out of stock</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 px-3 pb-3 pt-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
          {brandName(product.brand)}
        </span>
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 min-h-[36px] text-[13px] font-semibold leading-snug text-ink-800 transition hover:text-brand-600"
        >
          {product.name}
        </Link>

        <Rating value={product.rating} count={product.reviewCount} size={12} />

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-1">
          <span className="font-display text-[16px] font-extrabold text-ink-900">{formatBDT(product.price)}</span>
          {product.oldPrice && (
            <span className="text-[11px] font-medium text-ink-400 line-through">{formatBDT(product.oldPrice)}</span>
          )}
        </div>

        {lowStock && product.stock > 0 ? (
          <span className="text-[10.5px] font-semibold text-deal-500">Only {product.stock} left in stock</span>
        ) : (
          <span className="text-[10.5px] font-medium text-emerald-600">In stock</span>
        )}

        <button
          type="button"
          disabled={product.stock === 0}
          onClick={() => addToCart(product.slug)}
          className="mt-1.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-ink-200 bg-white text-[12px] font-semibold text-ink-700 transition hover:border-brand-600 hover:bg-brand-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-ink-200 disabled:hover:bg-white disabled:hover:text-ink-700"
        >
          <ShoppingCart size={14} />
          Add to cart
        </button>
      </div>
    </article>
  );
}
