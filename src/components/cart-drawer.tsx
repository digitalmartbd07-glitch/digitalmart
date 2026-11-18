"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { formatBDT } from "@/lib/data";
import { useStore } from "@/components/store-provider";
import { useSiteSettings } from "@/components/site-settings-provider";

export function CartDrawer() {
  const { cartOpen, closeCart, cartLines, cartSubtotal, setQty, removeFromCart } = useStore();
  const { settings } = useSiteSettings();
  const delivery = settings.store.delivery;

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [closeCart]);

  return (
    <div className={`fixed inset-0 z-[80] ${cartOpen ? "" : "pointer-events-none"}`} aria-hidden={!cartOpen}>
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-ink-950/50 backdrop-blur-[2px] transition-opacity duration-300 ${
          cartOpen ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl transition-transform duration-300 ${
          cartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag size={18} className="text-brand-600" />
            <h2 className="font-display text-base font-bold text-ink-900">
              Your cart
              <span className="ml-1.5 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                {cartLines.reduce((sum, line) => sum + line.qty, 0)}
              </span>
            </h2>
          </div>
          <button
            onClick={closeCart}
            aria-label="Close cart"
            className="grid h-9 w-9 place-items-center rounded-full text-ink-400 transition hover:bg-ink-50 hover:text-ink-800"
          >
            <X size={18} />
          </button>
        </header>

        {cartLines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-brand-50 text-brand-500">
              <ShoppingBag size={34} />
            </div>
            <div>
              <p className="font-display text-lg font-bold text-ink-900">Your cart is empty</p>
              <p className="mt-1 text-sm text-ink-500">Add something you love and it will show up here.</p>
            </div>
            <Link href="/products" onClick={closeCart} className="btn btn-primary">
              Start shopping <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-start gap-2 border-b border-ink-100 bg-brand-50/40 px-5 py-3">
              <Truck size={14} className="mt-0.5 shrink-0 text-brand-600" />
              <p className="text-[11px] leading-relaxed text-ink-600">
                Dhaka <span className="font-bold text-ink-900">{formatBDT(delivery.dhaka)}</span> · outside{" "}
                <span className="font-bold text-ink-900">{formatBDT(delivery.outside)}</span> · express{" "}
                <span className="font-bold text-ink-900">{formatBDT(delivery.express)}</span>
              </p>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="space-y-4">
                {cartLines.map(({ product, qty }) => (
                  <li key={product.slug} className="flex gap-3">
                    <Link
                      href={`/product/${product.slug}`}
                      onClick={closeCart}
                      className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl border border-ink-100 bg-white"
                    >
                      <Image src={product.images[0]} alt={product.name} fill sizes="76px" className="object-contain p-1.5" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-[12.5px] font-semibold leading-snug text-ink-800 hover:text-brand-600"
                      >
                        {product.name}
                      </Link>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center rounded-lg border border-ink-200">
                          <button
                            onClick={() => setQty(product.slug, qty - 1)}
                            aria-label="Decrease quantity"
                            className="grid h-7 w-7 place-items-center text-ink-500 hover:text-ink-900"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-6 text-center text-[12px] font-semibold">{qty}</span>
                          <button
                            onClick={() => setQty(product.slug, qty + 1)}
                            aria-label="Increase quantity"
                            className="grid h-7 w-7 place-items-center text-ink-500 hover:text-ink-900"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-bold text-ink-900">{formatBDT(product.price * qty)}</span>
                          <button
                            onClick={() => removeFromCart(product.slug)}
                            aria-label={`Remove ${product.name}`}
                            className="text-ink-300 transition hover:text-deal-500"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <footer className="border-t border-ink-100 px-5 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-500">Subtotal</span>
                <span className="font-display text-xl font-extrabold text-ink-900">{formatBDT(cartSubtotal)}</span>
              </div>
              <p className="mt-1 text-[11px] text-ink-400">Delivery charge is calculated at checkout.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href="/cart" onClick={closeCart} className="btn btn-ghost">
                  View cart
                </Link>
                <Link href="/checkout" onClick={closeCart} className="btn btn-primary">
                  Checkout
                </Link>
              </div>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
