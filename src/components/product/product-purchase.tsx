"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, GitCompareArrows, Heart, ShoppingCart, Truck, Zap } from "lucide-react";
import { useStore } from "@/components/store-provider";
import { ProductShare } from "@/components/product/product-share";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function ProductPurchase({
  product,
  showTrust = false,
  showSellerNote = false,
}: {
  product: Product;
  showTrust?: boolean;
  showSellerNote?: boolean;
}) {
  const router = useRouter();
  const { mounted, addToCart, toggleWishlist, toggleCompare, wishlist, compare } = useStore();
  const [qty, setQty] = useState(1);
  const saved = mounted && wishlist.includes(product.slug);
  const comparing = mounted && compare.includes(product.slug);
  const maxQty = Math.max(1, Math.min(product.stock, 10));
  const outOfStock = product.stock === 0;

  return (
    <div>
      <div className="mb-[25px] flex flex-wrap items-center gap-3">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={maxQty}
          value={qty}
          aria-label="Quantity"
          onChange={(event) => {
            const next = Number.parseInt(event.target.value, 10);
            setQty(Number.isFinite(next) ? Math.min(maxQty, Math.max(1, next)) : 1);
          }}
          className="h-[43px] w-[70px] rounded-[4px] border border-[#ddd] bg-white text-center text-[14px] text-[#333] outline-none focus:border-[#ef4a23]"
        />

        <button
          type="button"
          disabled={outOfStock}
          onClick={() => addToCart(product.slug, qty)}
          className="inline-flex h-[43px] items-center justify-center gap-2 rounded-[4px] bg-[#82b440] px-[30px] text-[15px] font-semibold text-white transition hover:bg-[#719d37] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingCart size={15} /> Add to Cart
        </button>

        <button
          type="button"
          disabled={outOfStock}
          onClick={() => {
            addToCart(product.slug, qty, false);
            router.push("/checkout");
          }}
          className="order-last inline-flex h-[43px] w-full items-center justify-center gap-2 rounded-[4px] bg-[#ef4a23] px-[26px] text-[15px] font-semibold text-white transition hover:bg-[#d63f1b] disabled:cursor-not-allowed disabled:opacity-50 sm:order-none sm:w-auto"
        >
          <Zap size={15} /> Buy Now
        </button>

        <button
          type="button"
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          title={saved ? "In wishlist" : "Add to wishlist"}
          onClick={() => toggleWishlist(product.slug)}
          className={cn(
            "grid h-[42px] w-[42px] place-items-center rounded-[4px] border bg-white transition",
            saved ? "border-[#ef4a23] text-[#ef4a23]" : "border-[#ddd] text-[#555] hover:border-[#999] hover:text-black"
          )}
        >
          <Heart size={16} className={saved ? "fill-[#ef4a23]" : ""} />
        </button>
        <button
          type="button"
          aria-label={comparing ? "Remove from compare list" : "Compare"}
          title={comparing ? "In compare list" : "Compare"}
          onClick={() => toggleCompare(product.slug)}
          className={cn(
            "grid h-[42px] w-[42px] place-items-center rounded-[4px] border bg-white transition",
            comparing ? "border-[#ef4a23] text-[#ef4a23]" : "border-[#ddd] text-[#555] hover:border-[#999] hover:text-black"
          )}
        >
          <GitCompareArrows size={16} />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee] pt-[18px]">
        <div className="flex items-center gap-2">
          <Link
            href="/return-policy"
            title="Delivery & returns"
            aria-label="Delivery & returns"
            className="grid h-[42px] w-[42px] place-items-center rounded-[4px] border border-[#ddd] bg-white text-[#555] transition hover:border-[#999] hover:text-black"
          >
            <Truck size={16} />
          </Link>
          <Link
            href="/warranty-policy"
            title="Warranty & EMI"
            aria-label="Warranty & EMI"
            className="grid h-[42px] w-[42px] place-items-center rounded-[4px] border border-[#ddd] bg-white text-[#555] transition hover:border-[#999] hover:text-black"
          >
            <CreditCard size={16} />
          </Link>
        </div>
        <ProductShare title={product.name} />
      </div>

      {outOfStock && (
        <p className="mt-3 text-[12px] font-semibold text-[#ef4a23]">Currently out of stock</p>
      )}

      {showTrust && (
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#eee] pt-4">
          <div className="flex items-start gap-2">
            <Truck size={15} className="mt-0.5 shrink-0 text-[#ef4a23]" />
            <div>
              <p className="text-[12px] font-semibold text-[#333]">Delivery from ৳80</p>
              <p className="text-[11px] leading-snug text-[#888]">Inside Dhaka 24–48 hours</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <CreditCard size={15} className="mt-0.5 shrink-0 text-[#82b440]" />
            <div>
              <p className="text-[12px] font-semibold text-[#333]">{product.warranty}</p>
              <p className="text-[11px] leading-snug text-[#888]">Official service support</p>
            </div>
          </div>
        </div>
      )}

      {showSellerNote && (
        <div className="mt-4 rounded-[6px] bg-[#f2f4f8] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#666]">
          <span className="font-bold text-[#333]">Want a better price?</span> Call{" "}
          <a href={brand.supportPhoneHref} className="font-bold text-[#ef4a23]">
            {brand.supportPhone}
          </a>{" "}
          or order today for nationwide delivery from ৳80.
        </div>
      )}
    </div>
  );
}
