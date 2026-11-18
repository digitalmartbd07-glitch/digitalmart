"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, Heart, LayoutDashboard, LogIn, MapPin, Package, HelpCircle } from "lucide-react";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

const links = [
  { label: "Overview", href: "/account", icon: LayoutDashboard },
  { label: "My orders", href: "/account/orders", icon: Package },
  { label: "Wishlist", href: "/wishlist", icon: Heart },
  { label: "Compare", href: "/compare", icon: GitCompareArrows },
  { label: "Saved addresses", href: "/account#addresses", icon: MapPin },
  { label: "Help centre", href: "/faq", icon: HelpCircle },
  { label: "Sign in", href: "/login", icon: LogIn },
];

export function AccountSidebar() {
  const pathname = usePathname();

  return (
    <aside className="lg:sticky lg:top-[150px] lg:self-start">
      <div className="rounded-2xl border border-ink-100 bg-white p-2.5">
        <nav aria-label="Account">
          <ul className="space-y-0.5">
            {links.map((link) => {
              const active = link.href === "/account" ? pathname === "/account" : pathname.startsWith(link.href.split("#")[0]);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 text-[12px] font-semibold transition",
                      active ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50"
                    )}
                  >
                    <link.icon size={15} className={active ? "text-brand-600" : "text-ink-400"} />
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      <div className="mt-2.5 rounded-xl border border-ink-100 bg-ink-50 p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Need a hand?</p>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
          Call <a href={brand.supportPhoneHref} className="font-bold text-brand-700">{brand.supportPhone}</a> or message us on WhatsApp.
        </p>
      </div>
    </aside>
  );
}
