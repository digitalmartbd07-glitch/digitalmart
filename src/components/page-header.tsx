import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";

export function PageHeader({
  eyebrow,
  title,
  description,
  items,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  items: Crumb[];
}) {
  return (
    <section className="relative overflow-hidden border-b border-ink-100 bg-white">
      <div className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-brand-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -left-16 bottom-0 h-48 w-48 rounded-full bg-brand-50 blur-2xl" />
      <div className="container-page relative py-7 sm:py-9">
        <Breadcrumbs items={items} />
        {eyebrow && (
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-600">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 font-display text-[26px] font-extrabold tracking-tight text-ink-900 sm:text-[34px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-ink-500">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
