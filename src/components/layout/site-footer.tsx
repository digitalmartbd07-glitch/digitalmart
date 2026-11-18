"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { socialIconMap } from "@/components/ui/social-icons";
import { useSiteSettings } from "@/components/site-settings-provider";
import { brand } from "@/lib/brand";

const payments = ["bKash", "Nagad", "Rocket", "Visa", "Mastercard", "COD"];

const isExternal = (href: string) => /^(https?:|tel:|mailto:)/.test(href);

function FooterLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  if (isExternal(href)) {
    const newTab = href.startsWith("http");
    return (
      <a
        href={href}
        className={className}
        {...(newTab ? { target: "_blank", rel: "noreferrer" } : {})}
      >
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
  const columns = footer.columns.filter((column) => column.title.trim());
  const membership = footer.membership.filter((item) => item.visible && item.label.trim());
  const socials = footer.socials.filter((item) => item.visible && item.href.trim());

  return (
    <footer id="site-footer" className="mt-16 scroll-mt-24 bg-brand-900 text-white">
      <div className="h-1 bg-gradient-to-r from-flame-500 via-brand-500 to-brand-300" />

      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr]">
        <div>
          <Logo dark compact />
          <p className="mt-4 max-w-sm text-[12.5px] leading-relaxed text-white/60">{footer.about}</p>
          <ul className="mt-5 space-y-2 text-[12.5px] text-white/70">
            <li className="flex items-start gap-2">
              <MapPin size={15} className="mt-0.5 shrink-0 text-brand-300" />
              <span>
                {brand.address.shop}, {brand.address.building}, {brand.address.street},{" "}
                {brand.address.area}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Phone size={15} className="shrink-0 text-brand-300" />
              <a href={brand.supportPhoneHref} className="transition hover:text-white">
                {brand.supportPhone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail size={15} className="shrink-0 text-brand-300" />
              <a href={`mailto:${brand.supportEmail}`} className="transition hover:text-white">
                {brand.supportEmail}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Clock size={15} className="shrink-0 text-brand-300" />
              <span>
                {brand.hours.compact} · {brand.hours.closedNote}
              </span>
            </li>
          </ul>
          <a
            href={footer.mapHref}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-[11.5px] font-semibold text-white/80 transition hover:border-brand-300/60 hover:bg-white/10 hover:text-white"
          >
            <MapPin size={13} className="text-brand-300" />
            {footer.mapLabel}
            <ArrowUpRight size={12} />
          </a>
        </div>

        {columns.map((column) => {
          const links = column.links.filter((link) => link.visible && link.label.trim());
          if (links.length === 0) return null;
          return (
            <div key={column.id}>
              <h3 className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {links.map((link) => (
                  <li key={link.id}>
                    <FooterLink
                      href={link.href}
                      className="text-[12.5px] text-white/60 transition hover:text-white"
                    >
                      {link.label}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {(membership.length > 0 || socials.length > 0) && (
        <div className="border-t border-white/10">
          <div className="container-page grid gap-8 py-7 md:grid-cols-2">
            {membership.length > 0 && (
              <div>
                <h3 className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white">
                  Membership
                </h3>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  {membership.map((item) => {
                    const tile = (
                      <span className="flex h-11 min-w-[84px] items-center justify-center rounded-lg bg-white px-3 shadow-sm">
                        {item.image ? (
                          <span className="relative block h-6 w-16">
                            <Image
                              src={item.image}
                              alt={item.label}
                              fill
                              unoptimized
                              sizes="64px"
                              className="object-contain"
                            />
                          </span>
                        ) : (
                          <span className="text-[11px] font-extrabold tracking-wide text-brand-800">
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
                        className="transition hover:-translate-y-0.5 hover:opacity-90"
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
              </div>
            )}

            {socials.length > 0 && (
              <div className="md:text-right">
                <h3 className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white">
                  Follow Us
                </h3>
                <div className="mt-3 flex flex-wrap items-center gap-2 md:justify-end">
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
                        className="grid h-9 w-9 place-items-center rounded-lg bg-white/5 text-white/70 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-brand-600 hover:text-white"
                      >
                        <Icon size={16} />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-4 text-[11px] text-white/50 md:flex-row">
          <p>© 2026 DigitalMart BD. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {payments.map((payment) => (
              <span
                key={payment}
                className="rounded border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/70"
              >
                {payment}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/admin" className="transition hover:text-white">
              Store admin
            </Link>
            <span>Prices include VAT. E&amp;OE.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
