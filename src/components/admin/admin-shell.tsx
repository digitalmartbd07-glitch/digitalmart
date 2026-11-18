"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgePercent,
  Camera,
  Check,
  Cloud,
  CloudOff,
  Compass,
  ExternalLink,
  FileText,
  Gauge,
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
  Settings2,
  Shapes,
  Star,
  Undo2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { AdminLogo } from "@/components/ui/logo";
import { useSiteSettings } from "@/components/site-settings-provider";
import { useContent } from "@/components/content-provider";
import { getSession, isEditorPath, signOut } from "@/lib/admin-auth";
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
  { match: (p) => p.startsWith("/admin/speed"), title: "Speed & performance" },
  { match: (p) => p === "/admin/products/new", title: "Add product" },
  { match: (p) => p.startsWith("/admin/products/edit"), title: "Edit product" },
  { match: (p) => p.startsWith("/admin/products"), title: "Products" },
  { match: (p) => p.startsWith("/admin/categories"), title: "Categories" },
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
  { href: "/admin/analytics", label: "Analytics", icon: LineChart },
  { href: "/admin/visitors", label: "Visitors", icon: Users },
  { href: "/admin/speed", label: "Speed & performance", icon: Gauge },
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
    <div className="mt-5 first:mt-0">
      <p className="px-2 text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/30">{title}</p>
      <nav className="mt-2 space-y-1">
        {links.map(({ href, label, icon: Icon, exact, match }) => {
          const active = match ? match(pathname) : exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold transition",
                active
                  ? "bg-brand-600 text-white shadow-[0_8px_20px_-10px_rgba(242,89,28,0.9)]"
                  : "text-white/55 hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon size={16} />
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
  const { settings, reset, draft, dirty, commitDraft, discardDraft } = useSiteSettings();
  const { syncStatus } = useContent();
  const [open, setOpen] = useState(false);
  const [savedTick, setSavedTick] = useState(false);

  const storeName = settings.identity.storeName || "DigitalMart";
  const pageTitle = pageTitles.find((entry) => entry.match(pathname))?.title ?? "Admin";
  const session = getSession();
  const isEditor = session?.role === "editor";
  const roleLabel = isEditor ? "Editor" : "Administrator";
  const visibleMainLinks = isEditor ? mainLinks.filter((link) => link.href !== "/admin/speed") : mainLinks;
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
    signOut();
    router.replace("/admin/login");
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
    <div className="flex h-full flex-col bg-[#131527] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <span className="inline-flex items-center gap-2.5">
          <span className="rounded-lg bg-white px-2 py-1.5 shadow-sm">
            <AdminLogo className="[&_img]:h-5" />
          </span>
          <span className="rounded-md bg-brand-600/15 px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.18em] text-brand-400 ring-1 ring-brand-500/30">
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

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <NavGroup title="Main" links={visibleMainLinks} pathname={pathname} onNavigate={() => setOpen(false)} />
        <NavGroup title="Catalog" links={catalogLinks} pathname={pathname} onNavigate={() => setOpen(false)} />
        <NavGroup title="Content" links={contentLinks} pathname={pathname} onNavigate={() => setOpen(false)} />
        <NavGroup title="Storefront" links={visibleStorefrontLinks} pathname={pathname} onNavigate={() => setOpen(false)} />

        <p className="mt-6 px-2 text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/35">Shortcuts</p>
        <nav className="mt-2 space-y-1">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to store
          </Link>
          <Link
            href="/builder"
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            <Camera size={16} />
            Builder page
          </Link>
        </nav>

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
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Demo mode</p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/55">
                Changes are saved in this browser. Add the MONGODB_URI secret to sync them with the live store.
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
    <div className="admin-theme flex min-h-screen bg-ink-50">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[256px] lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div onClick={() => setOpen(false)} className="absolute inset-0 bg-ink-950/60" />
          <aside className="absolute inset-y-0 left-0 w-[86%] max-w-[300px] shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-[256px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink-100 bg-white px-4 lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open admin menu"
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-600 transition hover:bg-ink-50 lg:hidden"
          >
            <Menu size={20} />
          </button>
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-brand-600">
              {storeName} admin
            </p>
            <p className="font-display text-[15px] font-extrabold tracking-tight text-ink-900">{pageTitle}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              title="View store"
              aria-label="View store"
              className="hidden h-9 w-9 place-items-center rounded-lg border border-ink-200 bg-white text-ink-500 transition hover:border-brand-300 hover:text-brand-600 sm:grid"
            >
              <ExternalLink size={14} />
            </Link>
            <span className="hidden items-center gap-2.5 rounded-full border border-ink-100 bg-ink-50/60 py-1 pl-1 pr-3 md:flex">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-[12px] font-extrabold text-white">
                {(session?.username ?? storeName).charAt(0).toUpperCase()}
              </span>
              <span className="leading-tight">
                <span className="block text-[11.5px] font-bold text-ink-900">{session?.username ?? storeName}</span>
                <span className="block text-[9.5px] font-semibold text-ink-400">{roleLabel}</span>
              </span>
            </span>
            {!isEditor && (
              <Link
                href="/admin/account"
                className="flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                <KeyRound size={13} className="text-brand-600" />
                Password
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-red-200 hover:text-red-600"
            >
              <LogOut size={13} className="text-brand-600" />
              Logout
            </button>
          </div>
        </header>

        <main className={cn("w-full min-w-0 flex-1 px-4 py-6 lg:px-6 lg:py-8 2xl:px-8", draft && "pb-24")}>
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
                  className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-4 py-2 text-[12px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(0,38,175,0.9)] transition hover:from-brand-800 hover:to-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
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
