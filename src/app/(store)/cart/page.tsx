"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { useStore } from "@/components/store-provider";
import { useSiteSettings } from "@/components/site-settings-provider";
import { coupons, formatBDT } from "@/lib/data";
import { cn } from "@/lib/utils";

export default function CartPage() {
  const { cartLines, cartSubtotal, setQty, removeFromCart } = useStore();
  const { settings } = useSiteSettings();
  const storeDelivery = settings.store.delivery;
  const deliveryChoices = [
    { id: "inside", label: "Inside Dhaka metro", charge: storeDelivery.dhaka, eta: "24–48 hours" },
    { id: "outside", label: "Outside Dhaka", charge: storeDelivery.outside, eta: "3–5 working days" },
  ];
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  const [couponError, setCouponError] = useState("");
  const [delivery, setDelivery] = useState("inside");

  const coupon = coupons.find((item) => item.code === applied);
  const discount = useMemo(() => {
    if (!coupon) return 0;
    if (coupon.type === "percent") return Math.round((cartSubtotal * coupon.value) / 100);
    if (coupon.type === "flat") return coupon.value;
    return 0;
  }, [coupon, cartSubtotal]);

  const baseCharge = deliveryChoices.find((choice) => choice.id === delivery)?.charge ?? storeDelivery.dhaka;
  const freeDelivery = coupon?.type === "shipping";
  const deliveryCharge = freeDelivery ? 0 : baseCharge;
  const total = Math.max(0, cartSubtotal - discount) + deliveryCharge;

  const applyCoupon = () => {
    const found = coupons.find((item) => item.code === code.trim().toUpperCase());
    if (!found) {
      setCouponError("That coupon code is not valid.");
      return;
    }
    if (cartSubtotal < found.minSpend) {
      setCouponError(`Minimum spend for this coupon is ${formatBDT(found.minSpend)}.`);
      return;
    }
    setApplied(found.code);
    window.localStorage.setItem("dm_coupon", found.code);
    setCouponError("");
  };

  return (
    <div className="container-page py-4 lg:py-6">
      <Breadcrumbs items={[{ label: "Shopping cart" }]} />
      <h1 className="mt-3 font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">
        Shopping cart
      </h1>
      <p className="mt-1 text-[12px] text-ink-500">
        {cartLines.length === 0 ? "Your cart is waiting for something great." : `${cartLines.length} item${cartLines.length > 1 ? "s" : ""} ready for checkout.`}
      </p>

      {cartLines.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-16 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-500">
            <ShoppingBag size={28} />
          </span>
          <p className="mt-4 font-display text-lg font-bold text-ink-900">Your cart is empty</p>
          <p className="mt-1 max-w-sm text-[12px] text-ink-500">Explore our best sellers or browse the full catalogue to find your next upgrade.</p>
          <div className="mt-4 flex gap-2">
            <Link href="/products?sort=popular" className="btn btn-primary">
              Shop best sellers <ArrowRight size={14} />
            </Link>
            <Link href="/products" className="btn btn-ghost">
              Browse all
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white">
              <div className="hidden grid-cols-[1fr_110px_120px_40px] gap-3 border-b border-ink-100 bg-ink-50/60 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-ink-400 sm:grid">
                <span>Product</span>
                <span className="text-center">Quantity</span>
                <span className="text-right">Total</span>
                <span />
              </div>
              <ul className="divide-y divide-ink-100">
                {cartLines.map(({ product, qty }) => (
                  <li key={product.slug} className="grid grid-cols-[80px_1fr] gap-3 px-4 py-3.5 sm:grid-cols-[1fr_110px_120px_40px] sm:items-center">
                    <div className="col-span-2 flex gap-3 sm:col-span-1">
                      <Link href={`/product/${product.slug}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-ink-100 bg-white">
                        <Image src={product.images[0]} alt={product.name} fill sizes="80px" className="object-contain p-1.5" />
                      </Link>
                      <div className="min-w-0">
                        <Link href={`/product/${product.slug}`} className="line-clamp-2 text-[12.5px] font-semibold leading-snug text-ink-800 hover:text-brand-600">
                          {product.name}
                        </Link>
                        <p className="mt-1 text-[10.5px] uppercase tracking-wide text-ink-400">{product.sku}</p>
                        <p className="mt-1 text-[12px] font-bold text-ink-900">{formatBDT(product.price)}</p>
                        {product.stock <= 6 && (
                          <p className="mt-0.5 text-[10px] font-semibold text-deal-500">Only {product.stock} left</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center">
                      <div className="inline-flex h-8 items-center rounded-lg border border-ink-200">
                        <button onClick={() => setQty(product.slug, qty - 1)} aria-label="Decrease quantity" className="grid h-full w-7 place-items-center text-ink-500 hover:text-ink-900">
                          <Minus size={11} />
                        </button>
                        <span className="w-6 text-center text-[11.5px] font-bold">{qty}</span>
                        <button onClick={() => setQty(product.slug, qty + 1)} aria-label="Increase quantity" className="grid h-full w-7 place-items-center text-ink-500 hover:text-ink-900">
                          <Plus size={11} />
                        </button>
                      </div>
                    </div>

                    <p className="hidden text-right text-[13px] font-extrabold text-ink-900 sm:block">
                      {formatBDT(product.price * qty)}
                    </p>

                    <button
                      onClick={() => removeFromCart(product.slug)}
                      aria-label={`Remove ${product.name}`}
                      className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-ink-300 transition hover:bg-red-50 hover:text-deal-500 sm:ml-0"
                    >
                      <Trash2 size={15} />
                    </button>
                    <p className="col-span-2 text-right text-[13px] font-extrabold text-ink-900 sm:hidden">
                      {formatBDT(product.price * qty)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-ink-100 bg-white p-4">
              <p className="text-[12px] font-bold text-ink-900">Delivery estimate</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {deliveryChoices.map((choice) => (
                  <label
                    key={choice.id}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-xl border p-3 transition",
                      delivery === choice.id ? "border-brand-500 bg-brand-50/50" : "border-ink-200 hover:border-ink-300"
                    )}
                  >
                    <span>
                      <span className="block text-[11.5px] font-bold text-ink-800">{choice.label}</span>
                      <span className="block text-[10px] text-ink-400">{choice.eta}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-[11.5px] font-bold text-ink-900">
                        {freeDelivery ? "Free" : formatBDT(choice.charge)}
                      </span>
                      <input
                        type="radio"
                        name="delivery"
                        checked={delivery === choice.id}
                        onChange={() => setDelivery(choice.id)}
                        className="h-3.5 w-3.5 accent-brand-600"
                      />
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-2 flex items-start gap-1 text-[10.5px] leading-relaxed text-ink-400">
                <Truck size={12} className="mt-0.5 shrink-0" /> {storeDelivery.note}
              </p>
            </div>
          </div>

          <aside className="lg:sticky lg:top-[150px] lg:self-start">
            <div className="rounded-2xl border border-ink-100 bg-white p-4">
              <h2 className="font-display text-[15px] font-bold text-ink-900">Order summary</h2>

              <div className="mt-3 space-y-2 text-[12px]">
                <div className="flex justify-between text-ink-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-ink-900">{formatBDT(cartSubtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Coupon ({applied})</span>
                    <span className="font-semibold">−{formatBDT(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink-600">
                  <span>Delivery</span>
                  <span className="font-semibold text-ink-900">{deliveryCharge === 0 ? "Free" : formatBDT(deliveryCharge)}</span>
                </div>
                <div className="flex justify-between border-t border-ink-100 pt-2 text-[13px]">
                  <span className="font-bold text-ink-900">Total</span>
                  <span className="font-display text-lg font-extrabold text-ink-900">{formatBDT(total)}</span>
                </div>
              </div>

              <div className="mt-3 border-t border-ink-100 pt-3">
                <p className="mb-1.5 flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-500">
                  <Tag size={12} /> Coupon code
                </p>
                {applied ? (
                  <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                    <span className="text-[11.5px] font-bold text-emerald-700">{applied} applied</span>
                    <button onClick={() => { setApplied(null); window.localStorage.removeItem("dm_coupon"); }} aria-label="Remove coupon" className="text-emerald-600 hover:text-emerald-800">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-1.5">
                    <input
                      value={code}
                      onChange={(event) => setCode(event.target.value)}
                      placeholder="Try DIGITAL10"
                      className="field h-9 flex-1 text-[11.5px] uppercase"
                    />
                    <button onClick={applyCoupon} className="rounded-lg bg-ink-900 px-3 text-[11px] font-semibold text-white hover:bg-ink-800">
                      Apply
                    </button>
                  </div>
                )}
                {couponError && <p className="mt-1 text-[10px] font-medium text-deal-500">{couponError}</p>}
                <p className="mt-1.5 text-[9.5px] text-ink-400">Try DIGITAL10, DMART500 or FREESHIP.</p>
              </div>

              <Link href="/checkout" className="btn btn-primary mt-4 w-full">
                Proceed to checkout <ArrowRight size={15} />
              </Link>
              <Link href="/products" className="mt-2 block text-center text-[10.5px] font-semibold text-ink-400 hover:text-brand-600">
                Continue shopping
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
