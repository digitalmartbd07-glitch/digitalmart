import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Cpu, Laptop, MonitorSmartphone, Sparkles } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";

export function Collections() {
  return (
    <section>
      <SectionHeading
        eyebrow="Curated collections"
        title="Shop by collection"
        description="Ready-to-go setups for every kind of user — from lecture halls to tournament desks."
        href="/products"
        linkLabel="Browse catalogue"
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <Link
          href="/category/laptops"
          className="group relative flex min-h-[250px] overflow-hidden rounded-2xl border border-ink-100 bg-white sm:min-h-[280px]"
        >
          <div className="absolute inset-0">
            <Image
              src="/images/hero/laptop-hero.png"
              alt="Laptop collection"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center transition duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/10" />
          </div>
          <div className="relative flex max-w-[58%] flex-col justify-center p-5 sm:p-6">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-700 ring-1 ring-brand-100">
              <Laptop size={11} /> Laptop collection
            </span>
            <h3 className="mt-2.5 font-display text-[24px] font-extrabold leading-tight tracking-tight text-ink-900 sm:text-[28px]">
              Work. Study.
              <span className="block text-brand-600">Create.</span>
            </h3>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-500">
              Everyday notebooks, ultrabooks and gaming laptops from Lenovo, ASUS, HP, Dell and Apple.
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {["From ৳59,900", "Official warranty", "2-year coverage"].map((item) => (
                <li key={item} className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-ink-600 ring-1 ring-ink-100">
                  {item}
                </li>
              ))}
            </ul>
            <span className="mt-4 inline-flex w-fit items-center gap-1.5 text-[12px] font-bold text-brand-700">
              Shop laptops
              <ArrowRight size={14} className="transition group-hover:translate-x-1" />
            </span>
          </div>
        </Link>

        <Link
          href="/category/desktop-pcs"
          className="group relative flex min-h-[250px] overflow-hidden rounded-2xl border border-ink-800 bg-ink-950 sm:min-h-[280px]"
        >
          <div className="absolute inset-0">
            <Image
              src="/images/hero/desktop-hero.png"
              alt="Desktop PC collection"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center transition duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/20" />
          </div>
          <div className="relative flex max-w-[62%] flex-col justify-center p-5 sm:p-6">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-200 ring-1 ring-white/15">
              <MonitorSmartphone size={11} /> Desktop collection
            </span>
            <h3 className="mt-2.5 font-display text-[24px] font-extrabold leading-tight tracking-tight text-white sm:text-[28px]">
              Build. Upgrade.
              <span className="block bg-gradient-to-r from-brand-400 to-emerald-300 bg-clip-text text-transparent">
                Dominate.
              </span>
            </h3>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/60">
              Gaming rigs, office PCs and creator workstations — assembled, tested and delivered ready to use.
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {["Free assembly", "Stress tested", "2-year shop warranty"].map((item) => (
                <li key={item} className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/75">
                  {item}
                </li>
              ))}
            </ul>
            <span className="mt-4 inline-flex w-fit items-center gap-1.5 text-[12px] font-bold text-white">
              Shop desktops
              <ArrowRight size={14} className="transition group-hover:translate-x-1" />
            </span>
          </div>
          <Cpu size={120} strokeWidth={1} className="absolute -bottom-6 right-2 text-white/10" />
          <Sparkles size={20} className="absolute right-5 top-5 text-amber-300/80" />
        </Link>
      </div>
    </section>
  );
}
