"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgePercent, Check, Copy, Gift, Truck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { useContent } from "@/components/content-provider";
import { formatContentDate, type Offer } from "@/lib/content";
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

  const active = offers.filter((offer) => offer.active);

  const copy = (code: string) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopied(code);
      setTimeout(() => setCopied(""), 1800);
    });
  };

  return (
    <>
      <PageHeader
        eyebrow="Save more"
        title="Offers & coupon codes"
        description="Active promotions you can use at checkout. Codes are applied before delivery charges unless stated otherwise."
        items={[{ label: "Offers" }]}
      />

      <div className="container-page py-8">
        {!mounted ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-52 animate-pulse rounded-2xl border border-ink-100 bg-white" />
            ))}
          </div>
        ) : active.length === 0 ? (
          <div className="surface p-10 text-center">
            <p className="font-display text-[18px] font-bold text-ink-900">No active offers right now</p>
            <p className="mt-1 text-[12.5px] text-ink-500">Check back soon or browse the catalogue for current pricing.</p>
            <Link href="/products" className="btn btn-primary mt-5">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((offer) => {
              const meta = kindMeta[offer.kind];
              const Icon = meta.icon;
              return (
                <article
                  key={offer.id}
                  className="relative flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white p-5 transition hover:border-brand-200 hover:shadow-card"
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
                  <p className="relative mt-1 text-[12px] font-semibold text-ink-700">{offer.title}</p>
                  <p className="relative mt-1.5 text-[11.5px] leading-relaxed text-ink-500">{offer.description}</p>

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
