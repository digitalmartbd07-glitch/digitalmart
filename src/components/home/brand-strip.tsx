import Link from "next/link";
import { brands } from "@/lib/data";
import { SectionHeading } from "@/components/section-heading";

export function BrandStrip({
  slugs,
  eyebrow = "Authorised brands",
  title = "Shop trusted brands",
  description = "We stock official channel products with valid warranty — no grey imports.",
}: {
  slugs?: string[];
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  const visible = slugs && slugs.length > 0 ? brands.filter((brand) => slugs.includes(brand.slug)) : brands.slice(0, 12);

  if (visible.length === 0) return null;

  return (
    <section>
      <SectionHeading eyebrow={eyebrow} title={title} description={description} />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {visible.map((brand) => (
          <Link
            key={brand.slug}
            href={`/brand/${brand.slug}`}
            className="group flex items-center gap-2.5 rounded-xl border border-ink-100 bg-white px-3 py-3 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-50 font-display text-[13px] font-extrabold text-ink-500 transition group-hover:bg-brand-600 group-hover:text-white">
              {brand.name.charAt(0)}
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
