"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, CreditCard, ShieldCheck, Ticket, Truck } from "lucide-react";
import { useSiteSettings } from "@/components/site-settings-provider";
import { formatBDT, heroSlides } from "@/lib/data";
import { cn } from "@/lib/utils";

export function Hero() {
  const { settings } = useSiteSettings();
  const emi = settings.store.emiEnabled;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const go = useCallback((index: number) => {
    setActive((index + heroSlides.length) % heroSlides.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    timer.current = setInterval(() => setActive((current) => (current + 1) % heroSlides.length), 6500);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [paused]);

  const activeTheme = heroSlides[active]?.theme ?? "dark";

  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_286px]">
      <section
        aria-label="Featured offers"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative min-h-[430px] overflow-hidden rounded-2xl bg-ink-900 sm:min-h-[400px] lg:min-h-[430px]"
      >
        {heroSlides.map((slide, index) => {
          const dark = slide.theme === "dark";
          return (
            <div
              key={slide.id}
              aria-hidden={index !== active}
              className={cn(
                "absolute inset-0 transition-opacity duration-700",
                index === active ? "z-10 opacity-100" : "z-0 opacity-0"
              )}
            >
              <div
                className={cn(
                  "absolute inset-0",
                  dark
                    ? "bg-[radial-gradient(120%_120%_at_85%_10%,#123a8a_0%,#0a1630_45%,#070c18_100%)]"
                    : "bg-[radial-gradient(120%_120%_at_85%_15%,#dbe9ff_0%,#f3f7ff_50%,#eef4ff_100%)]"
                )}
              />
              <div className="absolute inset-y-0 right-0 w-full sm:w-[62%]">
                <Image
                  src={slide.image}
                  alt=""
                  fill
                  priority={index === 0}
                  sizes="(max-width: 640px) 100vw, 62vw"
                  className={cn(
                    "object-cover",
                    dark ? "opacity-90" : "opacity-95",
                    "object-right"
                  )}
                />
                <div
                  className={cn(
                    "absolute inset-0",
                    dark
                      ? "bg-gradient-to-r from-ink-950 via-ink-950/55 to-transparent"
                      : "bg-gradient-to-r from-[#eef4ff] via-[#eef4ff]/60 to-transparent"
                  )}
                />
              </div>

              <div className="relative flex h-full max-w-[600px] flex-col justify-center px-6 pb-16 pt-8 sm:px-9 lg:px-11">
                <span
                  className={cn(
                    "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em]",
                    dark
                      ? "bg-white/10 text-brand-200 ring-1 ring-white/15"
                      : "bg-white text-brand-700 shadow-sm ring-1 ring-brand-100"
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {slide.eyebrow}
                </span>

                <h1
                  className={cn(
                    "mt-4 font-display text-[34px] font-extrabold leading-[1.03] tracking-tight sm:text-[44px] lg:text-[52px]",
                    dark ? "text-white" : "text-ink-900"
                  )}
                >
                  {slide.title}
                  <span className="block bg-gradient-to-r from-brand-400 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                    {slide.highlight}
                  </span>
                </h1>

                <p
                  className={cn(
                    "mt-3 max-w-[400px] text-[12.5px] leading-relaxed sm:text-[13.5px]",
                    dark ? "text-white/65" : "text-ink-500"
                  )}
                >
                  {slide.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <Link
                    href={slide.href}
                    className={cn(
                      "btn",
                      dark ? "bg-white text-ink-900 hover:bg-brand-50" : "bg-brand-600 text-white hover:bg-brand-700"
                    )}
                  >
                    {slide.cta} <ArrowRight size={15} />
                  </Link>
                  <Link
                    href={slide.secondaryHref}
                    className={cn(
                      "btn border",
                      dark
                        ? "border-white/20 bg-white/5 text-white hover:bg-white/10"
                        : "border-ink-200 bg-white/80 text-ink-700 hover:border-brand-300"
                    )}
                  >
                    {slide.secondaryCta}
                  </Link>
                </div>

                <div
                  className={cn(
                    "mt-5 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold",
                    dark ? "bg-amber-400/15 text-amber-300" : "bg-amber-100 text-amber-700"
                  )}
                >
                  <Ticket size={12} />
                  {slide.accent}
                </div>
              </div>
            </div>
          );
        })}

        <div className="absolute bottom-4 left-6 z-20 flex items-center gap-2 sm:left-9 lg:left-11">
          {heroSlides.map((slide, index) => (
            <button
              key={slide.id}
              onClick={() => go(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === active}
              className={cn(
                "h-1.5 rounded-full transition-all",
                index === active
                  ? cn("w-7", activeTheme === "dark" ? "bg-white" : "bg-ink-900")
                  : activeTheme === "dark"
                    ? "w-1.5 bg-white/40 hover:bg-white/70"
                    : "w-1.5 bg-ink-900/25 hover:bg-ink-900/50"
              )}
            />
          ))}
        </div>

        <div className="absolute bottom-4 right-4 z-20 hidden items-center gap-1.5 sm:flex">
          <button
            onClick={() => go(active - 1)}
            aria-label="Previous slide"
            className={cn(
              "grid h-8 w-8 place-items-center rounded-full border backdrop-blur transition",
              activeTheme === "dark"
                ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                : "border-ink-900/10 bg-white/70 text-ink-800 hover:bg-white"
            )}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => go(active + 1)}
            aria-label="Next slide"
            className={cn(
              "grid h-8 w-8 place-items-center rounded-full border backdrop-blur transition",
              activeTheme === "dark"
                ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                : "border-ink-900/10 bg-white/70 text-ink-800 hover:bg-white"
            )}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <Link
          href="/products?deal=1"
          className="group relative flex min-h-[130px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-900 p-4 text-white sm:min-h-[180px] lg:min-h-0"
        >
          <span className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
          <span className="absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-cyan-400/20 blur-2xl" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200">Today only</p>
              <p className="mt-1 font-display text-[19px] font-extrabold leading-tight">Deals of the day</p>
              <p className="mt-1 text-[11px] text-white/65">Up to 25% off selected tech</p>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 ring-1 ring-white/20">
              <Ticket size={17} />
            </span>
          </div>
          <span className="relative mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold">
            Shop offers
            <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
          </span>
        </Link>

        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2 lg:col-span-1 lg:grid-cols-1">
          <div className="flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-3.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
              <Truck size={17} />
            </span>
            <div>
              <p className="text-[12px] font-bold text-ink-900">Nationwide delivery</p>
              <p className="text-[10.5px] leading-snug text-ink-500">
                All 64 districts · from {formatBDT(settings.store.delivery.dhaka)}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-3.5">
            <span
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                emi ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
              )}
            >
              {emi ? <CreditCard size={17} /> : <ShieldCheck size={17} />}
            </span>
            <div>
              <p className="text-[12px] font-bold text-ink-900">{emi ? "0% EMI available" : "Official warranty"}</p>
              <p className="text-[10.5px] leading-snug text-ink-500">
                {emi ? settings.store.emiNote : "100% genuine products with warranty coverage"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
