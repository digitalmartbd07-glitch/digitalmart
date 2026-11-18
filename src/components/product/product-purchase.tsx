"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, GitCompareArrows, Heart, Minus, Plus, ShieldCheck, ShoppingCart, Truck, Undo2 } from "lucide-react";
import { useStore } from "@/components/store-provider";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function ProductPurchase({ product }: { product: Product }) {
  const router = useRouter();
  const { mounted, addToCart, toggleWishlist, toggleCompare, wishlist, compare } = useStore();
  const [qty, setQty] = useState(1);
  const saved = mounted && wishlist.includes(product.slug);
  const comparing = mounted && compare.includes(product.slug);
  const maxQty = Math.max(1, Math.min(product.stock, 10));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex h-11 items-center rounded-xl border border-ink-200 bg-white">
          <button
            onClick={() => setQty((value) => Math.max(1, value - 1))}
            aria-label="Decrease quantity"
            className="grid h-full w-10 place-items-center text-ink-500 transition hover:text-ink-900"
          >
            <Minus size={15} />
          </button>
          <span className="w-8 text-center text-[13px] font-bold text-ink-900">{qty}</span>
          <button
            onClick={() => setQty((value) => Math.min(maxQty, value + 1))}
            aria-label="Increase quantity"
            className="grid h-full w-10 place-items-center text-ink-500 transition hover:text-ink-900"
          >
            <Plus size={15} />
          </button>
        </div>

        <button
          type="button"
          disabled={product.stock === 0}
          onClick={() => addToCart(product.slug, qty)}
          className="btn btn-primary h-11 flex-1"
        >
          <ShoppingCart size={16} /> Add to cart
        </button>

        <button
          type="button"
          disabled={product.stock === 0}
          onClick={() => {
            addToCart(product.slug, qty, false);
            router.push("/checkout");
          }}
          className="btn btn-dark h-11 flex-1"
        >
          Buy now
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => toggleWishlist(product.slug)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11.5px] font-semibold transition",
            saved
              ? "border-deal-500 bg-red-50 text-deal-500"
              : "border-ink-200 bg-white text-ink-600 hover:border-deal-300 hover:text-deal-500"
          )}
        >
          <Heart size={14} className={saved ? "fill-deal-500" : ""} />
          {saved ? "Saved to wishlist" : "Add to wishlist"}
        </button>
        <button
          onClick={() => toggleCompare(product.slug)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11.5px] font-semibold transition",
            comparing
              ? "border-brand-500 bg-brand-50 text-brand-700"
              : "border-ink-200 bg-white text-ink-600 hover:border-brand-300 hover:text-brand-700"
          )}
        >
          <GitCompareArrows size={14} />
          {comparing ? "In compare list" : "Compare"}
        </button>
      </div>

      {product.stock > 0 ? (
        <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-600">
          <Check size={14} /> In stock — ships within 24 hours
        </p>
      ) : (
        <p className="text-[11.5px] font-semibold text-deal-500">Currently out of stock</p>
      )}

      <div className="grid grid-cols-2 gap-2 border-t border-ink-100 pt-4">
        <div className="flex items-start gap-2">
          <Truck size={16} className="mt-0.5 shrink-0 text-brand-500" />
          <div>
            <p className="text-[11.5px] font-bold text-ink-800">Delivery from ৳80</p>
            <p className="text-[10px] leading-snug text-ink-400">Inside Dhaka 24–48 hours</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-500" />
          <div>
            <p className="text-[11.5px] font-bold text-ink-800">{product.warranty}</p>
            <p className="text-[10px] leading-snug text-ink-400">Official service support</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Undo2 size={16} className="mt-0.5 shrink-0 text-amber-500" />
          <div>
            <p className="text-[11.5px] font-bold text-ink-800">7-day returns</p>
            <p className="text-[10px] leading-snug text-ink-400">Unopened, sealed items</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Check size={16} className="mt-0.5 shrink-0 text-brand-500" />
          <div>
            <p className="text-[11.5px] font-bold text-ink-800">COD available</p>
            <p className="text-[10px] leading-snug text-ink-400">Pay after checking</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-ink-50 px-3.5 py-3 text-[10.5px] leading-relaxed text-ink-500">
        <span className="font-bold text-ink-700">Want a better price?</span> Call{" "}
        <a href={brand.supportPhoneHref} className="font-bold text-brand-700">
          {brand.supportPhone}
        </a>{" "}
        or order today for nationwide delivery from ৳80.
      </div>
    </div>
  );
}
