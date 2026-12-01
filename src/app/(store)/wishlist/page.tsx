"use client";

import Link from "next/link";
import { ArrowRight, Heart, LogIn, Package, ShoppingBag, Sparkles } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductCard } from "@/components/product-card";
import { useAuth } from "@/components/auth-provider";
import { useCatalog } from "@/components/catalog-provider";
import { useStore } from "@/components/store-provider";
import { formatBDT } from "@/lib/data";
import { cn } from "@/lib/utils";

export default function WishlistPage() {
  const { mounted, wishlist, addToCart } = useStore();
  const { user } = useAuth();
  const { products } = useCatalog();

  const items = products.filter((product) => wishlist.includes(product.slug));
  const inStock = items.filter((product) => product.stock > 0);
  const value = items.reduce((sum, product) => sum + product.price, 0);

  const recommended = products
    .filter((product) => product.active && !wishlist.includes(product.slug))
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
    .slice(0, 5);

  return (
    <div className="container-page py-4 lg:py-6">
      <Breadcrumbs items={[{ label: "Wishlist" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">My wishlist</h1>
          <p className="mt-1 text-[12px] text-ink-500">
            {mounted ? `${items.length} saved product${items.length === 1 ? "" : "s"} · ready when you are` : "Loading your saved products…"}
          </p>
        </div>
        {mounted && items.length > 0 && (
          <div className="flex gap-2">
            <button onClick={() => inStock.forEach((product) => addToCart(product.slug, 1, false))} className="btn btn-ghost">
              <ShoppingBag size={15} /> Add in-stock items
            </button>
            <Link href="/products" className="btn btn-primary">
              Keep shopping <ArrowRight size={14} />
            </Link>
          </div>
        )}
      </div>

      {!user && (
        <div className="auth-anim mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-brand-100 bg-brand-50/60 px-3.5 py-2.5 text-[11px] text-brand-900">
          <LogIn size={13} className="text-brand-600" />
          <span className="font-semibold">Signed out — this list lives only in this browser.</span>
          <Link href="/login?next=/wishlist" className="font-bold text-brand-700 underline">
            Sign in
          </Link>
          <span className="text-brand-900/60">to keep it on every device.</span>
        </div>
      )}

      {!mounted ? (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-80 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="auth-pop mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-14 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-red-50 text-deal-500">
            <Heart size={28} />
          </span>
          <p className="mt-4 font-display text-lg font-bold text-ink-900">Your wishlist is empty</p>
          <p className="mt-1 max-w-sm text-[12px] text-ink-500">
            Tap the heart icon on any product to save it here for later. Saved items stay in sync once you sign in.
          </p>
          <Link href="/products" className="btn btn-primary mt-4">
            Discover products <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {[
              { label: "Saved products", value: String(items.length), icon: Heart, tone: "bg-red-50 text-deal-500" },
              { label: "In stock now", value: String(inStock.length), icon: Package, tone: "bg-emerald-50 text-emerald-600" },
              { label: "List value", value: formatBDT(value), icon: Sparkles, tone: "bg-brand-50 text-brand-600" },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className="auth-anim rounded-xl border border-ink-100 bg-white p-3"
                style={{ animationDelay: `${index * 0.06}s` }}
              >
                <span className={cn("grid h-7 w-7 place-items-center rounded-lg", stat.tone)}>
                  <stat.icon size={14} />
                </span>
                <p className="mt-2 font-display text-[16px] font-extrabold leading-none text-ink-900">{stat.value}</p>
                <p className="mt-1 text-[9.5px] text-ink-400">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}

      {recommended.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[16px] font-bold text-ink-900">Recommended for you</h2>
              <p className="mt-0.5 text-[11px] text-ink-500">Top-rated picks from the catalogue, chosen around what you save.</p>
            </div>
            <Link href="/products" className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-600 hover:underline">
              Browse all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
            {recommended.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
