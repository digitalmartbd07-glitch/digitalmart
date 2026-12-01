"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { socialIconMap } from "@/components/ui/social-icons";
import { useSiteSettings } from "@/components/site-settings-provider";
import { brand } from "@/lib/brand";

const payments = [
  { label: "bKash", href: "https://www.bkash.com" },
  { label: "Nagad", href: "https://nagad.com.bd" },
  { label: "Rocket", href: "https://www.dutchbanglabank.com/rocket" },
  { label: "Visa", href: "https://www.visa.com.bd" },
  { label: "Mastercard", href: "https://www.mastercard.com" },
  { label: "COD", href: "/faq#payments" },
];

const isExternal = (href: string) => /^(https?:|tel:|mailto:)/.test(href);

function FooterLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  if (isExternal(href)) {
    const newTab = href.startsWith("http");
    return (
      <a href={href} className={className} {...(newTab ? { target: "_blank", rel: "noreferrer" } : {})}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function SiteFooter() {
  const { settings } = useSiteSettings();
  const footer = settings.footer;
  const storeName = settings.identity.storeName || "DigitalMart BD";
  const columns = footer.columns.filter((column) => column.title.trim());
  const membership = footer.membership.filter((item) => item.visible && item.label.trim());
  const socials = footer.socials.filter((item) => item.visible && item.href.trim());

  return (
    <footer id="site-footer" className="mt-16 scroll-mt-24">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(110deg,#081621_0%,#122b45_62%,#1d4266_100%)] px-5 py-6 shadow-[0_24px_50px_-30px_rgba(8,22,33,0.7)] sm:px-8 sm:py-7">
          <div className="pointer-events-none absolute -right-14 -top-24 h-60 w-60 rounded-full bg-[#ef4a23]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#f5b83d]/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffb49c]">
                {storeName} support
              </p>
              <h3 className="mt-1.5 font-display text-[19px] font-extrabold leading-tight text-white sm:text-[23px]">
                Need help choosing your next upgrade?
              </h3>
              <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-white/60">
                Talk to our specialists about stock, pricing and compatibility — before you place the order.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <a
                href={brand.supportPhoneHref}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4a23] to-[#ff7a45] px-4 py-2.5 text-[12px] font-bold text-white shadow-[0_12px_24px_-14px_rgba(239,74,35,0.9)] transition hover:-translate-y-0.5 hover:from-[#d63d18] hover:to-[#ef4a23]"
              >
                <Phone size={14} />
                {brand.supportPhone}
              </a>
              <a
                href={brand.whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/[0.06] px-4 py-2.5 text-[12px] font-semibold text-white/85 transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/10 hover:text-white"
              >
                <MessageCircle size={14} className="text-[#7ee2a8]" />
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 bg-[linear-gradient(180deg,#081621_0%,#0a1a2a_100%)] text-white">
        <div className="h-1 bg-gradient-to-r from-[#ef4a23] via-[#ff7a45] to-[#f5b83d]" />

        <div className="container-page grid gap-x-8 gap-y-9 py-10 sm:grid-cols-2 lg:grid-cols-[1.45fr_0.85fr_0.95fr_0.95fr_1.1fr] lg:gap-x-6 lg:py-12 xl:gap-x-10">
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo dark compact className="[&>img]:h-11 [&>img]:sm:h-12" />
            <p className="mt-3.5 max-w-sm text-[12.5px] leading-relaxed text-white/55">{footer.about}</p>

            <div className="mt-4 grid gap-1.5">
              <a
                href={brand.supportPhoneHref}
                className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-white/80 transition hover:text-[#ffb49c]"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#ef4a23]/15 text-[#ff8a5c]">
                  <Phone size={12} />
                </span>
                {brand.supportPhone}
              </a>
              <a
                href={`mailto:${brand.supportEmail}`}
                className="inline-flex items-center gap-2 text-[12.5px] font-medium text-white/65 transition hover:text-[#ffb49c]"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#ef4a23]/15 text-[#ff8a5c]">
                  <Mail size={12} />
                </span>
                {brand.supportEmail}
              </a>
            </div>

            <div className="mt-3.5 space-y-1 text-[11.5px] leading-relaxed text-white/45">
              <p className="flex items-start gap-2">
                <MapPin size={12} className="mt-0.5 shrink-0 text-[#ff8a5c]" />
                <span>
                  {brand.address.shop}, {brand.address.building}, {brand.address.street}, {brand.address.area}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Clock size={12} className="shrink-0 text-[#ff8a5c]" />
                <span>
                  {brand.hours.compact} · {brand.hours.closedNote}
                </span>
              </p>
            </div>
            <a
              href={footer.mapHref}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#ffb49c] transition hover:text-white"
            >
              <MapPin size={12} />
              {footer.mapLabel}
              <ArrowUpRight size={12} />
            </a>
          </div>

          {columns.map((column) => {
            const links = column.links.filter((link) => link.visible && link.label.trim());
            if (links.length === 0) return null;
            return (
              <div key={column.id}>
                <h3 className="flex items-center gap-2 font-display text-[12px] font-bold uppercase tracking-[0.12em] text-white">
                  <span className="h-3 w-[3px] rounded-full bg-[#ef4a23]" />
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {links.map((link) => (
                    <li key={link.id}>
                      <FooterLink
                        href={link.href}
                        className="group inline-flex items-center gap-2 text-[12.5px] text-white/55 transition hover:text-[#ffb49c]"
                      >
                        <span className="h-1 w-1 rounded-full bg-white/20 transition group-hover:bg-[#ef4a23]" />
                        {link.label}
                      </FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          <div>
            {membership.length > 0 && (
              <>
                <h3 className="flex items-center gap-2 font-display text-[12px] font-bold uppercase tracking-[0.12em] text-white">
                  <span className="h-3 w-[3px] rounded-full bg-[#ef4a23]" />
                  Membership
                </h3>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {membership.map((item) => {
                    const tile = (
                      <span className="flex h-10 min-w-[76px] items-center justify-center rounded-lg bg-white px-2.5 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.8)] transition-transform duration-200 group-hover:scale-105">
                        {item.image ? (
                          <span className="relative block h-5 w-14">
                            <Image
                              src={item.image}
                              alt={item.label}
                              fill
                              unoptimized
                              sizes="56px"
                              className="object-contain"
                            />
                          </span>
                        ) : (
                          <span className="text-[10.5px] font-extrabold tracking-wide text-brand-800">
                            {item.label}
                          </span>
                        )}
                      </span>
                    );
                    return item.href.trim() ? (
                      <a
                        key={item.id}
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        title={item.label}
                        aria-label={item.label}
                        className="group transition hover:-translate-y-0.5 hover:opacity-90"
                      >
                        {tile}
                      </a>
                    ) : (
                      <span key={item.id} title={item.label}>
                        {tile}
                      </span>
                    );
                  })}
                </div>
              </>
            )}
            {socials.length > 0 && (
              <div className={membership.length > 0 ? "mt-6" : ""}>
                <h3 className="flex items-center gap-2 font-display text-[12px] font-bold uppercase tracking-[0.12em] text-white">
                  <span className="h-3 w-[3px] rounded-full bg-[#ef4a23]" />
                  Follow us
                </h3>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {socials.map((social) => {
                    const Icon = socialIconMap[social.icon] ?? socialIconMap.facebook;
                    return (
                      <a
                        key={social.id}
                        href={social.href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={social.label}
                        title={social.label}
                        className="group grid h-9 w-9 place-items-center rounded-lg bg-white/[0.06] text-white/70 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-[#ef4a23] hover:text-white hover:ring-[#ef4a23]"
                      >
                        <Icon size={16} className="transition-transform duration-200 group-hover:scale-110" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 bg-black/25">
          <div className="container-page flex flex-col items-center justify-between gap-2.5 py-3.5 text-[11px] text-white/45 sm:flex-row">
            <p className="text-center sm:text-left">
              © 2026 {storeName}. All rights reserved.
              <span className="hidden sm:inline"> Prices include VAT. E&amp;OE.</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
              {payments.map((payment) =>
                payment.href.startsWith("/") ? (
                  <Link
                    key={payment.label}
                    href={payment.href}
                    title={`${payment.label} payment`}
                    className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-1 text-[8px] font-semibold uppercase tracking-wide text-white/70 transition hover:border-[#ef4a23]/60 hover:bg-white/10 hover:text-white sm:px-2 sm:text-[9.5px]"
                  >
                    {payment.label}
                  </Link>
                ) : (
                  <a
                    key={payment.label}
                    href={payment.href}
                    target="_blank"
                    rel="noreferrer"
                    title={`${payment.label} payment`}
                    className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-1 text-[8px] font-semibold uppercase tracking-wide text-white/70 transition hover:border-[#ef4a23]/60 hover:bg-white/10 hover:text-white sm:px-2 sm:text-[9.5px]"
                  >
                    {payment.label}
                  </a>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
