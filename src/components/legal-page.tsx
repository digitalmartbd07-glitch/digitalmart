import { PageHeader } from "@/components/page-header";
import { brand } from "@/lib/brand";

export type LegalSection = {
  heading: string;
  body: string[];
  list?: string[];
};

export function LegalPage({
  title,
  description,
  updated,
  intro,
  sections,
}: {
  title: string;
  description: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <PageHeader
        eyebrow="Customer care"
        title={title}
        description={description}
        items={[{ label: title }]}
      />

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="surface p-6 sm:p-9">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-400">
            Last updated · {updated}
          </p>
          <p className="mt-3 text-[13.5px] leading-relaxed text-ink-600">{intro}</p>

          <div className="mt-8 space-y-8">
            {sections.map((section, index) => (
              <section key={section.heading} id={`section-${index + 1}`} className="scroll-mt-28">
                <h2 className="font-display text-[17px] font-bold text-ink-900">
                  {index + 1}. {section.heading}
                </h2>
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="mt-2.5 text-[13px] leading-relaxed text-ink-600">
                    {paragraph}
                  </p>
                ))}
                {section.list && (
                  <ul className="mt-3 space-y-2">
                    {section.list.map((item) => (
                      <li key={item} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-600">
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="mt-9 rounded-xl border border-ink-100 bg-ink-50/60 p-4 text-[12.5px] leading-relaxed text-ink-500">
            Questions about this policy? Email{" "}
            <a href={`mailto:${brand.supportEmail}`} className="font-semibold text-brand-700">
              {brand.supportEmail}
            </a>{" "}
            or call {brand.supportPhone} ({brand.hours.compact}).
          </div>
        </article>

        <aside className="hidden lg:block">
          <div className="sticky top-28 rounded-2xl border border-ink-100 bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-400">On this page</p>
            <ol className="mt-3 space-y-2">
              {sections.map((section, index) => (
                <li key={section.heading}>
                  <a
                    href={`#section-${index + 1}`}
                    className="text-[12px] leading-snug text-ink-500 transition hover:text-brand-600"
                  >
                    {index + 1}. {section.heading}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </>
  );
}
