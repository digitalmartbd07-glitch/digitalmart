"use client";

import Link from "next/link";
import { useCatalog } from "@/components/catalog-provider";
import { SectionHeading } from "@/components/section-heading";
import type { HeadingStyle } from "@/lib/content";
import { brands as dataBrands } from "@/lib/data";

export function BrandStrip({
  slugs,
  eyebrow = "Authorised brands",
  title = "Shop trusted brands",
  description = "We stock official channel products with valid warranty — no grey imports.",
  heading,
}: {
  slugs?: string[];
  eyebrow?: string;
  title?: string;
  description?: string;
  heading?: HeadingStyle;
}) {
  const { mounted, brands } = useCatalog();
  const source: { slug: string; name: string; origin: string; logo: string }[] = mounted
    ? brands.filter((brand) => brand.visible)
    : dataBrands.map((brand) => ({ ...brand, logo: "" }));
  const visible = slugs && slugs.length > 0 ? source.filter((brand) => slugs.includes(brand.slug)) : source.slice(0, 12);

  if (visible.length === 0) return null;

  return (
    <section>
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
        align={heading?.align ?? "left"}
        color={heading?.color}
        underline={heading?.underline}
        fontSize={heading?.fontSize}
      />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {visible.map((brand) => (
          <Link
            key={brand.slug}
            href={`/brand/${brand.slug}`}
            className="group flex items-center gap-2.5 rounded-xl border border-ink-100 bg-white px-3 py-3 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-ink-50 font-display text-[13px] font-extrabold text-ink-500 transition group-hover:bg-brand-600 group-hover:text-white">
              {mounted && brand.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin-supplied brand logo
                <img src={brand.logo} alt="" className="h-5 w-5 object-contain" />
              ) : (
                brand.name.charAt(0)
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-bold text-ink-800 group-hover:text-brand-700">
                {brand.name}
              </span>
              <span className="block truncate text-[9.5px] text-ink-400">{brand.origin}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
