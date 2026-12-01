"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgePercent,
  Bell,
  Camera,
  Check,
  Cloud,
  CloudOff,
  Compass,
  CreditCard,
  ExternalLink,
  FileText,
  Gauge,
  Gift,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  LineChart,
  ListFilter,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  Package,
  PanelBottom,
  PanelTop,
  PlusCircle,
  RotateCcw,
  Search,
  Settings2,
  Shapes,
  ShieldAlert,
  ShoppingBag,
  Star,
  Tag,
  TrendingUp,
  Undo2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { WelcomeOverlay } from "@/components/auth/welcome-overlay";
import { NotificationBell } from "./notification-bell";
import { useSiteSettings } from "@/components/site-settings-provider";
import { useContent } from "@/components/content-provider";
import { isEditorPath } from "@/lib/admin-auth";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

type NavLink = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  exact?: boolean;
  match?: (pathname: string) => boolean;
};

const pageTitles: { match: (pathname: string) => boolean; title: string }[] = [
  { match: (p) => p === "/admin", title: "Dashboard" },
  { match: (p) => p.startsWith("/admin/analytics"), title: "Analytics" },
  { match: (p) => p.startsWith("/admin/visitors"), title: "Visitors" },
  { match: (p) => p.startsWith("/admin/security"), title: "Security" },
  { match: (p) => p.startsWith("/admin/speed"), title: "Speed & performance" },
  { match: (p) => p.startsWith("/admin/notifications"), title: "Notifications" },
  { match: (p) => p.startsWith("/admin/live-chat"), title: "Live chat" },
  { match: (p) => p.startsWith("/admin/chat-settings"), title: "Live chat settings" },
  { match: (p) => p.startsWith("/admin/orders"), title: "Orders" },
  { match: (p) => p.startsWith("/admin/documents"), title: "Order documents" },
  { match: (p) => p.startsWith("/admin/payments"), title: "Payments" },
  { match: (p) => p.startsWith("/admin/points"), title: "Reward points" },
  { match: (p) => p.startsWith("/admin/coupons"), title: "Coupons" },
  { match: (p) => p.startsWith("/admin/seo/performance"), title: "SEO performance" },
  { match: (p) => p.startsWith("/admin/seo"), title: "SEO & search" },
  { match: (p) => p.startsWith("/admin/customers"), title: "Customers" },
  { match: (p) => p === "/admin/products/new", title: "Add product" },
  { match: (p) => p.startsWith("/admin/products/edit"), title: "Edit product" },
  { match: (p) => p.startsWith("/admin/products"), title: "Products" },
  { match: (p) => p.startsWith("/admin/categories"), title: "Categories" },
  { match: (p) => p.startsWith("/admin/brands"), title: "Brands" },
  { match: (p) => p.startsWith("/admin/filter-attributes"), title: "Filter attributes" },
  { match: (p) => p.startsWith("/admin/content/homepage"), title: "Homepage content" },
  { match: (p) => p.startsWith("/admin/content/pages"), title: "Pages" },
  { match: (p) => p.startsWith("/admin/content/posts"), title: "Posts / blog" },
  { match: (p) => p.startsWith("/admin/content/faq"), title: "FAQ manager" },
  { match: (p) => p.startsWith("/admin/content/offers"), title: "Offers manager" },
  { match: (p) => p.startsWith("/admin/content/team"), title: "Team members" },
  { match: (p) => p.startsWith("/admin/content/comments"), title: "Comments" },
  { match: (p) => p.startsWith("/admin/content/reviews"), title: "Product reviews" },
  { match: (p) => p.startsWith("/admin/content/questions"), title: "Customer questions" },
  { match: (p) => p.startsWith("/admin/header"), title: "Header & marquee" },
  { match: (p) => p.startsWith("/admin/footer"), title: "Footer & social" },
  { match: (p) => p.startsWith("/admin/navigation"), title: "Menu links" },
  { match: (p) => p.startsWith("/admin/settings"), title: "Store settings" },
  { match: (p) => p.startsWith("/admin/account"), title: "Account & security" },
];

const mainLinks: NavLink[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/live-chat", label: "Live chat", icon: MessageSquare },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/analytics", label: "Analytics", icon: LineChart },
  { href: "/admin/visitors", label: "Visitors", icon: Users },
  { href: "/admin/security", label: "Security", icon: ShieldAlert },
  { href: "/admin/speed", label: "Speed & performance", icon: Gauge },
];

const businessLinks: NavLink[] = [
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/documents", label: "Order documents", icon: FileText },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/points", label: "Reward points", icon: Gift },
  { href: "/admin/coupons", label: "Coupons", icon: BadgePercent },
  { href: "/admin/seo", label: "SEO & search", icon: Search, exact: true },
  { href: "/admin/seo/performance", label: "SEO performance", icon: TrendingUp },
  { href: "/admin/customers", label: "Customers", icon: Users },
];

const catalogLinks: NavLink[] = [
  {
    href: "/admin/products",
    label: "Products",
    icon: Package,
    match: (pathname) => pathname === "/admin/products" || pathname.startsWith("/admin/products/edit"),
  },
  { href: "/admin/products/new", label: "Add product", icon: PlusCircle, exact: true },
  { href: "/admin/categories", label: "Categories", icon: Shapes },
  { href: "/admin/brands", label: "Brands", icon: Tag },
  { href: "/admin/filter-attributes", label: "Filter attributes", icon: ListFilter },
];

const contentLinks: NavLink[] = [
  { href: "/admin/content/homepage", label: "Homepage content", icon: LayoutTemplate },
  { href: "/admin/content/pages", label: "Pages", icon: FileText },
  { href: "/admin/content/posts", label: "Posts / blog", icon: Newspaper },
  { href: "/admin/content/faq", label: "FAQ manager", icon: HelpCircle },
  { href: "/admin/content/offers", label: "Offers", icon: BadgePercent },
  { href: "/admin/content/team", label: "Team members", icon: UserRound },
  { href: "/admin/content/comments", label: "Comments", icon: MessageSquare },
  { href: "/admin/content/reviews", label: "Product reviews", icon: Star },
  { href: "/admin/content/questions", label: "Customer questions", icon: HelpCircle },
];

const storefrontLinks: NavLink[] = [
  { href: "/admin/header", label: "Header & marquee", icon: PanelTop },
  { href: "/admin/footer", label: "Footer & social", icon: PanelBottom },
  { href: "/admin/navigation", label: "Menu links", icon: Compass },
  { href: "/admin/chat-settings", label: "Live chat settings", icon: MessageSquare },
  { href: "/admin/settings", label: "Store settings", icon: Settings2 },
  { href: "/admin/account", label: "Account & security", icon: KeyRound },
];

function NavGroup({
  title,
  links,
  pathname,
  onNavigate,
}: {
  title: string;
  links: NavLink[];
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <div className="mt-[18px] first:mt-0">
      <p className="px-2.5 pb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748b]">{title}</p>
      <nav className="flex flex-col gap-0.5">
        {links.map(({ href, label, icon: Icon, exact, match }) => {
          const active = match ? match(pathname) : exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-[13.5px] font-semibold transition",
                active
                  ? "bg-gradient-to-r from-[#ef4a23]/20 to-[#ef4a23]/5 text-white shadow-[inset_3px_0_0_#ef4a23]"
                  : "text-[#b6c2d2] hover:bg-white/[0.06] hover:text-white"
              )}
            >
              <span className={cn("flex w-5 justify-center", active ? "text-[#ef4a23]" : "text-[#7d8ea3]")}>
                <Icon size={15} />
              </span>
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { settings, reset, draft, dirty, commitDraft, discardDraft } = useSiteSettings();
  const { syncStatus } = useContent();
  const [open, setOpen] = useState(false);
  const [savedTick, setSavedTick] = useState(false);

  const storeName = settings.identity.storeName || "DigitalMart";
  const pageTitle = pageTitles.find((entry) => entry.match(pathname))?.title ?? "Admin";
  const isEditor = user?.role === "editor";
  const displayName = user?.name ?? storeName;
  const visibleMainLinks = isEditor ? mainLinks.filter((link) => link.href !== "/admin/speed" && link.href !== "/admin/security") : mainLinks;
  const visibleStorefrontLinks = isEditor
    ? storefrontLinks.filter((link) => !isEditorPath(link.href))
    : storefrontLinks;

  const handleReset = () => {
    if (window.confirm("Reset the header, footer, marquee, category, EMI and delivery settings to the default demo values?")) {
      reset();
    }
  };

  const handleLogout = () => {
    if (draft && !window.confirm("You have unsaved changes. Sign out anyway?")) return;
    void logout().finally(() => router.replace("/admin/login"));
  };

  const handleDiscard = () => {
    if (window.confirm("Discard all staged changes? The storefront will keep the last saved version.")) {
      discardDraft();
    }
  };

  const handleSave = () => {
    commitDraft();
    setSavedTick(true);
    window.setTimeout(() => setSavedTick(false), 2200);
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-[linear-gradient(180deg,#0b1a2a_0%,#10233a_100%)] text-white">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-5">
        <span className="inline-flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- static bundled white wordmark for the dark sidebar */}
          <img src="/images/brand/dm-wordmark-light.svg" alt={storeName} className="h-9 w-auto" />
          <span className="rounded-md bg-[#ef4a23]/15 px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.18em] text-[#ffb49c] ring-1 ring-[#ef4a23]/30">
            Admin
          </span>
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close admin menu"
          className="grid h-8 w-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 lg:hidden"
        >
          <X size={17} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <NavGroup title="Main" links={visibleMainLinks} pathname={pathname} onNavigate={() => setOpen(false)} />
        <NavGroup title="Catalog" links={catalogLinks} pathname={pathname} onNavigate={() => setOpen(false)} />
        <NavGroup title="Content" links={contentLinks} pathname={pathname} onNavigate={() => setOpen(false)} />
        <NavGroup title="Business" links={businessLinks} pathname={pathname} onNavigate={() => setOpen(false)} />
        <NavGroup title="Website" links={visibleStorefrontLinks} pathname={pathname} onNavigate={() => setOpen(false)} />

        <div className="mt-[18px]">
          <p className="px-2.5 pb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748b]">Shortcuts</p>
          <nav className="flex flex-col gap-0.5">
            <a
              href="/"
              target="_blank"
              rel="noopener"
              className="flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-[13.5px] font-semibold text-[#b6c2d2] transition hover:bg-white/[0.06] hover:text-white"
            >
              <span className="flex w-5 justify-center text-[#7d8ea3]">
                <ExternalLink size={15} />
              </span>
              View website
            </a>
            <Link
              href="/builder"
              className="flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-[13.5px] font-semibold text-[#b6c2d2] transition hover:bg-white/[0.06] hover:text-white"
            >
              <span className="flex w-5 justify-center text-[#7d8ea3]">
                <Camera size={15} />
              </span>
              Builder page
            </Link>
          </nav>
        </div>

        <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.04] p-3">
          {syncStatus === "synced" ? (
            <>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                <Cloud size={11} /> Live sync on
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/55">
                Content is connected to the cloud database — every edit you save reaches the live storefront instantly.
              </p>
            </>
          ) : syncStatus === "error" ? (
            <>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-red-300">
                <CloudOff size={11} /> Sync problem
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/55">
                Could not reach the cloud database. Changes are still saved in this browser and will sync once the
                connection returns.
              </p>
            </>
          ) : (
            <>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Connecting to cloud</p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/55">
                Settings are being loaded from the cloud database. They sync automatically once the connection is ready.
              </p>
            </>
          )}
          <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-white/40">Admin contact</p>
          <a
            href={`mailto:${brand.adminEmail}`}
            className="mt-1 block break-all text-[11px] font-semibold text-white/70 transition hover:text-white"
          >
            {brand.adminEmail}
          </a>
        </div>
      </div>

      {!isEditor && (
        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            <RotateCcw size={15} />
            Reset to defaults
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="admin-theme flex min-h-screen bg-[#f4f6fa]">
      <WelcomeOverlay />
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[260px] lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div onClick={() => setOpen(false)} className="absolute inset-0 bg-ink-950/60" />
          <aside className="absolute inset-y-0 left-0 w-[86%] max-w-[300px] shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-[#e6eaf0] bg-white/92 px-4 py-3.5 backdrop-blur lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open admin menu"
            className="grid h-9 w-9 place-items-center rounded-lg border border-[#e6eaf0] bg-white text-ink-600 transition hover:bg-ink-50 lg:hidden"
          >
            <Menu size={19} />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#ef4a23]">{storeName} admin</p>
            <p className="truncate text-[20px] font-bold leading-tight tracking-[-0.01em] text-[#0b1a2a]">{pageTitle}</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <NotificationBell />
            <span className="hidden items-center gap-2.5 rounded-full border border-[#e6eaf0] bg-white py-1 pl-1 pr-3 md:flex">
              <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[linear-gradient(135deg,#0b1a2a,#16304c)] text-[13px] font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <span className="leading-tight">
                <span className="block text-[13px] font-semibold text-[#16202e]">{displayName}</span>
                <span className="block text-[11px] capitalize text-[#64748b]">{user?.role ?? "admin"}</span>
              </span>
            </span>
            {!isEditor && (
              <Link
                href="/admin/account"
                title="Change password"
                className="flex items-center gap-2 rounded-[9px] border border-[#e6eaf0] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#16202e] transition hover:bg-[#f8fafc]"
              >
                <KeyRound size={13} className="text-[#ef4a23]" />
                <span className="hidden sm:inline">Password</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-[9px] border border-[#e6eaf0] bg-white px-4 py-2.5 text-[13px] font-semibold text-red-600 transition hover:border-red-200 hover:bg-red-50"
            >
              <LogOut size={13} />
              Logout
            </button>
          </div>
        </header>

        <main className={cn("w-full min-w-0 flex-1 px-4 py-6 lg:px-8 lg:py-7", draft && "pb-24")}>
          <div key={pathname} className="admin-enter">
            {children}
          </div>
        </main>

        {draft && (
          <div className="fixed inset-x-0 bottom-0 z-50 border-t border-ink-200 bg-white/95 shadow-[0_-12px_30px_-18px_rgba(11,18,36,0.4)] backdrop-blur">
            <div className="flex flex-wrap items-center gap-3 px-4 py-3 lg:px-6 2xl:px-8">
              <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink-700">
                <span className={cn("h-2 w-2 rounded-full", dirty ? "bg-flame-500" : "bg-emerald-500")} />
                {dirty ? "Unsaved changes are staged" : "No changes to save"}
              </span>
              <span className="hidden text-[11px] text-ink-400 sm:inline">Nothing goes live until you save.</span>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDiscard}
                  disabled={!dirty}
                  className="flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 py-2 text-[12px] font-semibold text-ink-700 transition hover:border-red-200 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 size={13} />
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!dirty}
                  className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#ef4a23] to-[#ff7a45] px-4 py-2 text-[12px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(239,74,35,0.9)] transition hover:from-[#d63d18] hover:to-[#ef4a23] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savedTick ? <Check size={13} /> : null}
                  {savedTick ? "Saved" : "Save changes"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
