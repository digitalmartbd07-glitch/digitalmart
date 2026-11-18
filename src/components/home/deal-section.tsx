"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame, Timer } from "lucide-react";
import { dealProducts } from "@/lib/data";
import { ProductCard } from "@/components/product-card";

function useMidnightCountdown() {
  const [time, setTime] = useState<{ h: string; m: string; s: string } | null>(null);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const diff = Math.max(0, end.getTime() - now.getTime());
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setTime({
        h: String(h).padStart(2, "0"),
        m: String(m).padStart(2, "0"),
        s: String(s).padStart(2, "0"),
      });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  return time;
}

export function DealSection() {
  const time = useMidnightCountdown();

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[radial-gradient(120%_160%_at_10%_0%,#13265a_0%,#0a1224_55%,#070c18_100%)] p-4 sm:p-5">
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-brand-400/10 blur-3xl" />

      <div className="relative mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-deal-500 to-orange-600 text-white shadow-[0_10px_25px_-10px_rgba(239,47,69,0.9)]">
            <Flame size={21} />
          </span>
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400">
              <Timer size={11} /> Limited time
            </p>
            <h2 className="font-display text-[20px] font-extrabold tracking-tight text-white sm:text-[23px]">
              Deals of the day
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            {[
              { label: "HRS", value: time?.h },
              { label: "MIN", value: time?.m },
              { label: "SEC", value: time?.s },
            ].map((item) => (
              <div
                key={item.label}
                className="flex min-w-[46px] flex-col items-center rounded-lg border border-white/10 bg-white/[0.06] px-2 py-1.5"
              >
                <span className="font-display text-[16px] font-extrabold leading-none text-white tabular-nums">
                  {item.value ?? "--"}
                </span>
                <span className="mt-0.5 text-[8px] font-bold tracking-widest text-white/40">{item.label}</span>
              </div>
            ))}
          </div>
          <Link
            href="/products?deal=1"
            className="hidden items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-[11.5px] font-semibold text-white/80 transition hover:border-white/40 hover:text-white sm:inline-flex"
          >
            All offers <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      <div className="relative grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5">
        {dealProducts.map((product) => (
          <ProductCard key={product.id} product={product} className="border-transparent shadow-lg" />
        ))}
      </div>
    </section>
  );
}
