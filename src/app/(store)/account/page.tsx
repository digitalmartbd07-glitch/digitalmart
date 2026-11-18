"use client";

import Link from "next/link";
import {
  ArrowRight,
  GitCompareArrows,
  Heart,
  MapPin,
  Package,
  ShoppingBag,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { OrderCard } from "@/components/account/order-card";
import { useStore } from "@/components/store-provider";
import { formatBDT } from "@/lib/data";

export default function AccountPage() {
  const { mounted, orders, wishlist, compare } = useStore();
  const delivered = orders.filter((order) => order.status === "Delivered").length;
  const spend = orders.reduce((sum, order) => sum + order.total, 0);

  return (
    <>
      <Breadcrumbs items={[{ label: "My account" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">My account</h1>
          <p className="mt-1 text-[12px] text-ink-500">Your orders, saved items and delivery details on this device.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3 py-1.5 text-[10.5px] font-semibold text-ink-600">
          <UserRound size={12} /> Guest session
        </span>
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl bg-[linear-gradient(120deg,#0b1224,#0a2a6b_65%,#1157ff)] p-5 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-md">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200">
              <Sparkles size={11} /> Preview mode
            </p>
            <h2 className="mt-2 font-display text-[20px] font-extrabold leading-tight">You&apos;re shopping as a guest</h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/60">
              Orders placed on this device are saved here automatically. Full accounts, saved addresses and live courier
              tracking arrive with the admin backend.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/login" className="btn bg-white text-ink-900 hover:bg-brand-50">
              Sign in
            </Link>
            <Link href="/register" className="btn border border-white/20 bg-white/5 text-white hover:bg-white/10">
              Register
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: "Total orders", value: mounted ? String(orders.length) : "—", icon: Package },
          { label: "Delivered", value: mounted ? String(delivered) : "—", icon: ShoppingBag },
          { label: "Lifetime spend", value: mounted ? formatBDT(spend) : "—", icon: Sparkles },
          { label: "Wishlist items", value: mounted ? String(wishlist.length) : "—", icon: Heart },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-ink-100 bg-white p-3">
            <stat.icon size={15} className="text-brand-500" />
            <p className="mt-2 font-display text-[18px] font-extrabold leading-none text-ink-900">{stat.value}</p>
            <p className="mt-1 text-[10px] text-ink-400">{stat.label}</p>
          </div>
        ))}
      </div>

      <section className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-[15px] font-bold text-ink-900">Recent orders</h2>
          {orders.length > 0 && (
            <Link href="/account/orders" className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-600 hover:underline">
              View all <ArrowRight size={12} />
            </Link>
          )}
        </div>

        {!mounted ? (
          <div className="h-32 animate-pulse rounded-2xl bg-ink-100" />
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-5 py-10 text-center">
            <Package size={24} className="text-ink-300" />
            <p className="mt-2 text-[12.5px] font-bold text-ink-800">No orders yet</p>
            <p className="mt-0.5 text-[11px] text-ink-400">Your first order will show up here with tracking and invoice.</p>
            <Link href="/products" className="btn btn-primary mt-3 h-9 text-[11px]">
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {orders.slice(0, 3).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </section>

      <section id="addresses" className="mt-5 scroll-mt-40">
        <h2 className="mb-2 font-display text-[15px] font-bold text-ink-900">Saved addresses</h2>
        <div className="flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-500">
            <MapPin size={17} />
          </span>
          <div className="flex-1">
            <p className="text-[12px] font-bold text-ink-800">No saved addresses</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">
              You can enter a delivery address at checkout. Saving multiple addresses to your profile will be enabled with
              accounts.
            </p>
          </div>
          <Link href="/checkout" className="btn btn-ghost h-9 text-[11px]">
            Add at checkout
          </Link>
        </div>
      </section>

      <section className="mt-5 grid gap-2.5 sm:grid-cols-2">
        <Link href="/wishlist" className="group flex items-center gap-3 rounded-2xl border border-ink-100 bg-white p-4 transition hover:border-brand-200">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-red-50 text-deal-500">
            <Heart size={17} />
          </span>
          <span className="flex-1">
            <span className="block text-[12px] font-bold text-ink-800">Wishlist</span>
            <span className="block text-[10.5px] text-ink-400">{mounted ? `${wishlist.length} saved items` : "Saved items"}</span>
          </span>
          <ArrowRight size={14} className="text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
        </Link>
        <Link href="/compare" className="group flex items-center gap-3 rounded-2xl border border-ink-100 bg-white p-4 transition hover:border-brand-200">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-500">
            <GitCompareArrows size={17} />
          </span>
          <span className="flex-1">
            <span className="block text-[12px] font-bold text-ink-800">Compare list</span>
            <span className="block text-[10.5px] text-ink-400">{mounted ? `${compare.length} products selected` : "Compare products"}</span>
          </span>
          <ArrowRight size={14} className="text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
        </Link>
      </section>
    </>
  );
}
