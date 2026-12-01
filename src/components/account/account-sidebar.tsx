"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GitCompareArrows, Heart, LayoutDashboard, LogIn, LogOut, MapPin, Package, HelpCircle, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

const baseLinks = [
  { label: "Overview", href: "/account", icon: LayoutDashboard },
  { label: "My orders", href: "/account/orders", icon: Package },
  { label: "Wishlist", href: "/wishlist", icon: Heart },
  { label: "Compare", href: "/compare", icon: GitCompareArrows },
  { label: "Saved addresses", href: "/account#addresses", icon: MapPin },
  { label: "Help centre", href: "/faq", icon: HelpCircle },
];

export function AccountSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const links = user
    ? [...baseLinks, { label: "Profile & security", href: "/account/profile", icon: UserRound }]
    : [...baseLinks, { label: "Sign in", href: "/login", icon: LogIn }];

  const signOut = async () => {
    await logout();
    router.replace("/");
  };

  return (
    <aside className="lg:sticky lg:top-[150px] lg:self-start">
      <div className="rounded-2xl border border-ink-100 bg-white p-2.5">
        {user && (
          <div className="mb-2 rounded-xl bg-ink-50 px-3 py-2.5">
            <p className="text-[11.5px] font-bold text-ink-900">{user.name}</p>
            <p className="text-[10px] text-ink-400">{user.email}</p>
          </div>
        )}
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
            {user && (
              <li>
                <button
                  type="button"
                  onClick={signOut}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[12px] font-semibold text-ink-600 transition hover:bg-red-50 hover:text-red-700"
                >
                  <LogOut size={15} className="text-ink-400" />
                  Sign out
                </button>
              </li>
            )}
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
