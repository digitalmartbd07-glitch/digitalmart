"use client";

import Link from "next/link";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductCard } from "@/components/product-card";
import { useStore } from "@/components/store-provider";
import { getProduct } from "@/lib/data";

export default function WishlistPage() {
  const { mounted, wishlist, addToCart } = useStore();
  const items = wishlist.map((slug) => getProduct(slug)).filter((product) => product !== undefined);

  return (
    <div className="container-page py-4 lg:py-6">
      <Breadcrumbs items={[{ label: "Wishlist" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">My wishlist</h1>
          <p className="mt-1 text-[12px] text-ink-500">
            {mounted ? `${items.length} saved product${items.length === 1 ? "" : "s"}` : "Loading your saved products…"}
          </p>
        </div>
        {mounted && items.length > 0 && (
          <button
            onClick={() => items.forEach((product) => addToCart(product.slug, 1, false))}
            className="btn btn-ghost"
          >
            <ShoppingBag size={15} /> Add all to cart
          </button>
        )}
      </div>

      {!mounted ? (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-80 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-16 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-red-50 text-deal-500">
            <Heart size={28} />
          </span>
          <p className="mt-4 font-display text-lg font-bold text-ink-900">Your wishlist is empty</p>
          <p className="mt-1 max-w-sm text-[12px] text-ink-500">
            Tap the heart icon on any product to save it here for later.
          </p>
          <Link href="/products" className="btn btn-primary mt-4">
            Discover products <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
