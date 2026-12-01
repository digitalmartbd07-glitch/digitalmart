"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, BadgePercent, Check, Copy, Gift, Truck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { useContent } from "@/components/content-provider";
import { bannerWidthPercent, formatContentDate, offerStatus, type Offer } from "@/lib/content";
import { sanitizeHtml } from "@/lib/sanitize";
import { formatBDT } from "@/lib/data";

const kindMeta: Record<Offer["kind"], { label: string; icon: typeof BadgePercent }> = {
  percent: { label: "Percentage off", icon: BadgePercent },
  flat: { label: "Flat discount", icon: BadgePercent },
  shipping: { label: "Free delivery", icon: Truck },
  gift: { label: "Free gift", icon: Gift },
};

function offerValue(offer: Offer) {
  switch (offer.kind) {
    case "percent":
      return `${offer.value}% off`;
    case "flat":
      return `${formatBDT(offer.value)} off`;
    case "shipping":
      return "Free delivery";
    case "gift":
      return "Free gift";
  }
}

export function OffersView() {
  const { offers, mounted } = useContent();
  const [copied, setCopied] = useState("");

  const running = offers.filter((offer) => offerStatus(offer) === "running");

  const copy = (code: string) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopied(code);
      setTimeout(() => setCopied(""), 1800);
    });
  };

  const widthStyle = (offer: Offer): CSSProperties => {
    const percent = bannerWidthPercent(offer.width ?? "1/3") ?? 100 / 3;
    return { "--offer-w": `calc(${percent}% - 16px)` } as CSSProperties;
  };

  return (
    <>
      <PageHeader
        eyebrow="Save more"
        title="Offers & coupon codes"
        description="Running promotions you can use at checkout. Codes are applied before delivery charges unless stated otherwise."
        items={[{ label: "Offers" }]}
      />

      <div className="container-page py-8">
        {!mounted ? (
          <div className="flex flex-wrap gap-4">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-52 w-full animate-pulse rounded-2xl border border-ink-100 bg-white sm:w-[calc(50%-16px)] lg:w-[calc(33.33%-16px)]" />
            ))}
          </div>
        ) : running.length === 0 ? (
          <div className="surface p-10 text-center">
            <p className="font-display text-[18px] font-bold text-ink-900">No running offers right now</p>
            <p className="mt-1 text-[12.5px] text-ink-500">Check back soon or browse the catalogue for current pricing.</p>
            <Link href="/products" className="btn btn-primary mt-5">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap gap-4">
            {running.map((offer) => {
              const meta = kindMeta[offer.kind];
              const Icon = meta.icon;
              const hasMedia = Boolean(offer.bannerVideo || offer.bannerImage);

              if (hasMedia) {
                return (
                  <article
                    key={offer.id}
                    style={widthStyle(offer)}
                    className="group relative w-full overflow-hidden rounded-2xl border border-ink-100 bg-ink-900 shadow-sm transition hover:shadow-card lg:w-[var(--offer-w)]"
                  >
                    {offer.bannerVideo ? (
                      <video src={offer.bannerVideo} autoPlay muted loop playsInline className="h-auto w-full object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- admin uploads keep their own proportions
                      <img src={offer.bannerImage} alt={offer.title || "Offer banner"} className="h-auto w-full object-cover" />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/85 via-ink-950/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em] backdrop-blur">
                        <Icon size={11} /> {meta.label}
                      </span>
                      <h2 className="mt-2 font-display text-[19px] font-extrabold leading-tight drop-shadow">
                        {offerValue(offer)}
                      </h2>
                      {offer.title && <p className="mt-0.5 text-[12.5px] font-semibold text-white/85">{offer.title}</p>}
                      <dl className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[10.5px] text-white/75">
                        {offer.minSpend > 0 && <div className="flex gap-1"><dt>Min spend</dt><dd className="font-semibold text-white">{formatBDT(offer.minSpend)}</dd></div>}
                        {offer.expires && <div className="flex gap-1"><dt>Valid until</dt><dd className="font-semibold text-white">{formatContentDate(offer.expires)}</dd></div>}
                      </dl>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {offer.code && (
                          <>
                            <span className="rounded-lg border border-dashed border-white/50 bg-white/10 px-3 py-1.5 font-display text-[12px] font-extrabold tracking-[0.08em] backdrop-blur">
                              {offer.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => copy(offer.code)}
                              className="grid h-8 w-8 place-items-center rounded-lg border border-white/40 text-white/80 transition hover:border-white hover:text-white"
                              aria-label={`Copy code ${offer.code}`}
                            >
                              {copied === offer.code ? <Check size={14} className="text-emerald-300" /> : <Copy size={13} />}
                            </button>
                          </>
                        )}
                        <Link
                          href={offer.href || "/products"}
                          className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-ink-900 transition hover:bg-brand-50"
                        >
                          Shop the offer <ArrowRight size={12} />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              }

              return (
                <article
                  key={offer.id}
                  style={widthStyle(offer)}
                  className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white p-5 transition hover:border-brand-200 hover:shadow-card lg:w-[var(--offer-w)]"
                >
                  <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-brand-50" />
                  <div className="relative flex items-start justify-between gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white">
                      <Icon size={18} />
                    </span>
                    <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-brand-700">
                      {meta.label}
                    </span>
                  </div>

                  <h2 className="relative mt-3 font-display text-[19px] font-extrabold leading-tight text-ink-900">
                    {offerValue(offer)}
                  </h2>
                  {offer.title && <p className="relative mt-1 text-[12px] font-semibold text-ink-700">{offer.title}</p>}
                  {offer.descriptionHtml ? (
                    <div
                      className="rich-content relative mt-1.5 text-[11.5px] leading-relaxed text-ink-500"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(offer.descriptionHtml) }}
                    />
                  ) : offer.description ? (
                    <p className="relative mt-1.5 text-[11.5px] leading-relaxed text-ink-500">{offer.description}</p>
                  ) : null}

                  <dl className="relative mt-3 space-y-1 text-[10.5px] text-ink-500">
                    {offer.minSpend > 0 && (
                      <div className="flex justify-between gap-3">
                        <dt>Minimum spend</dt>
                        <dd className="font-semibold text-ink-700">{formatBDT(offer.minSpend)}</dd>
                      </div>
                    )}
                    {offer.expires && (
                      <div className="flex justify-between gap-3">
                        <dt>Valid until</dt>
                        <dd className="font-semibold text-ink-700">{formatContentDate(offer.expires)}</dd>
                      </div>
                    )}
                  </dl>

                  {offer.code ? (
                    <div className="relative mt-auto flex items-center gap-2 pt-4">
                      <span className="flex-1 truncate rounded-lg border border-dashed border-brand-300 bg-brand-50/60 px-3 py-2 text-center font-display text-[12.5px] font-extrabold tracking-[0.08em] text-brand-700">
                        {offer.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => copy(offer.code)}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-ink-200 text-ink-500 transition hover:border-brand-300 hover:text-brand-700"
                        aria-label={`Copy code ${offer.code}`}
                      >
                        {copied === offer.code ? <Check size={15} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                    </div>
                  ) : (
                    <div className="pt-4" />
                  )}

                  <Link
                    href={offer.href || "/products"}
                    className="relative mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-ink-900 px-3 py-2 text-[11.5px] font-bold text-white transition hover:bg-ink-800"
                  >
                    Shop the offer <ArrowRight size={13} />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
