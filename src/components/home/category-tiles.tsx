import Link from "next/link";
import {
  ArrowUpRight,
  Camera,
  Computer,
  Cpu,
  Gamepad2,
  HardDrive,
  Headphones,
  Laptop,
  Monitor,
  Printer,
  Router,
  Watch,
  type LucideIcon,
} from "lucide-react";
import { categories, productsInCategory } from "@/lib/data";
import type { Category } from "@/lib/types";

const iconMap: Record<Category["icon"], LucideIcon> = {
  laptop: Laptop,
  desktop: Computer,
  monitor: Monitor,
  cpu: Cpu,
  gaming: Gamepad2,
  headset: Headphones,
  router: Router,
  printer: Printer,
  watch: Watch,
  storage: HardDrive,
  camera: Camera,
};

export function CategoryTiles({ slugs }: { slugs?: string[] }) {
  const visible = slugs && slugs.length > 0 ? categories.filter((category) => slugs.includes(category.slug)) : categories;

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
      {visible.map((category) => {
        const Icon = iconMap[category.icon];
        const count = productsInCategory(category.slug).length;
        return (
          <Link
            key={category.slug}
            href={`/category/${category.slug}`}
            className={`group relative flex min-h-[132px] flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br ${category.tint} p-3.5 text-white shadow-[0_14px_30px_-18px_rgba(11,18,36,0.65)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-18px_rgba(17,87,255,0.5)]`}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.18]"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
                backgroundSize: "22px 22px",
              }}
            />
            <Icon
              size={96}
              strokeWidth={1}
              className="pointer-events-none absolute -bottom-4 -right-3 text-white/15 transition duration-500 group-hover:scale-110 group-hover:text-white/20"
            />
            <span className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-lg bg-white/15 ring-1 ring-white/25 backdrop-blur-sm transition group-hover:bg-white/25">
              <Icon size={16} />
            </span>
            <span className="absolute right-3 top-3 text-white/60 transition group-hover:text-white">
              <ArrowUpRight size={15} />
            </span>
            <span className="relative text-[12.5px] font-bold leading-tight drop-shadow-sm">{category.name}</span>
            <span className="relative mt-0.5 text-[10px] font-medium text-white/70">
              {count} products · {category.tagline}
            </span>
          </Link>
        );
      })}

      <Link
        href="/products"
        className="group flex min-h-[132px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-ink-300 bg-white/60 p-3.5 text-center transition hover:border-brand-400 hover:bg-brand-50"
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-100 text-ink-500 transition group-hover:bg-brand-100 group-hover:text-brand-700">
          <ArrowUpRight size={17} />
        </span>
        <span className="text-[12px] font-bold text-ink-700">All products</span>
        <span className="text-[10px] text-ink-400">{`Browse the full catalogue`}</span>
      </Link>
    </div>
  );
}
