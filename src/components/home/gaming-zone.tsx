import Link from "next/link";
import { ArrowRight, Gamepad2, Trophy, Zap } from "lucide-react";
import { productsInCategory } from "@/lib/data";
import { ProductCard } from "@/components/product-card";

export function GamingZone() {
  const gaming = [...productsInCategory("gaming")].sort((a, b) => b.sold - a.sold).slice(0, 4);

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[radial-gradient(120%_160%_at_85%_0%,#3b1249_0%,#160d2c_45%,#080614_100%)] px-4 py-6 sm:px-6">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px)",
          backgroundSize: "34px 34px",
        }}
      />
      <div className="pointer-events-none absolute -left-16 top-10 h-52 w-52 rounded-full bg-flame-600/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 bottom-0 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />

      <div className="relative">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-flame-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-flame-400 ring-1 ring-flame-400/25">
              <Gamepad2 size={11} /> Gaming zone
            </p>
            <h2 className="font-display text-[22px] font-extrabold tracking-tight text-white sm:text-[26px]">
              Level up your setup
            </h2>
            <p className="mt-1 text-[12px] text-white/55">
              Esports-grade keyboards, mice and headsets — tested by players, priced for Bangladesh.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10.5px] font-semibold text-white/70 sm:inline-flex">
              <Trophy size={12} className="text-amber-300" /> Tournament ready
            </span>
            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10.5px] font-semibold text-white/70 md:inline-flex">
              <Zap size={12} className="text-emerald-300" /> 1ms response
            </span>
            <Link
              href="/category/gaming"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[11.5px] font-bold text-ink-900 transition hover:bg-brand-50"
            >
              Explore gaming <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {gaming.map((product) => (
            <ProductCard key={product.id} product={product} className="border-transparent shadow-xl" />
          ))}
        </div>
      </div>
    </section>
  );
}
