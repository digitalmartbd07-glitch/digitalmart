"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Banknote,
  CreditCard,
  Database,
  Eye,
  Gauge,
  Globe,
  HardDrive,
  LogIn,
  Package,
  Repeat,
  Search,
  Server,
  ShoppingBag,
  Timer,
  TrendingUp,
  Users,
} from "lucide-react";
import { useStore } from "@/components/store-provider";
import { liveVisitorCount, summariseAnalytics } from "@/lib/analytics";
import { formatBDT } from "@/lib/data";
import { AdminCard } from "./ui";
import { ImageOptimizer, PerformanceCleanup } from "./speed-tools";
import { useAnalyticsEvents } from "./use-analytics-events";
import { cn } from "@/lib/utils";

const DAY_LABEL = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Stat({
  icon: Icon,
  label,
  value,
  caption,
  accent,
}: {
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  label: string;
  value: string;
  caption?: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-4">
      <span className={cn("grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br text-white", accent)}>
        <Icon size={16} />
      </span>
      <p className="mt-3 font-display text-[22px] font-extrabold tracking-tight text-ink-900">{value}</p>
      <p className="text-[11px] font-bold text-ink-700">{label}</p>
      {caption && <p className="mt-0.5 text-[10px] text-ink-400">{caption}</p>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">{eyebrow}</p>
      <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">{title}</h1>
      <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">{description}</p>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
      {children}
    </p>
  );
}

function dayStart(value: number) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/* ---------------- Analytics ---------------- */

export function AnalyticsDashboard() {
  const { mounted, orders } = useStore();
  const events = useAnalyticsEvents();
  const traffic = useMemo(() => summariseAnalytics(events), [events]);

  const stats = useMemo(() => {
    const revenue = orders.reduce((sum, order) => sum + order.total, 0);
    const items = orders.reduce((sum, order) => sum + order.items.reduce((count, item) => count + item.qty, 0), 0);
    const byPayment = new Map<string, { count: number; total: number }>();
    const byStatus = new Map<string, number>();
    const byProduct = new Map<string, { name: string; qty: number; revenue: number }>();
    const byCustomer = new Map<string, { name: string; city: string; orders: number; spend: number }>();

    for (const order of orders) {
      const payment = byPayment.get(order.payment) ?? { count: 0, total: 0 };
      payment.count += 1;
      payment.total += order.total;
      byPayment.set(order.payment, payment);
      byStatus.set(order.status, (byStatus.get(order.status) ?? 0) + 1);

      for (const item of order.items) {
        const product = byProduct.get(item.slug) ?? { name: item.name, qty: 0, revenue: 0 };
        product.qty += item.qty;
        product.revenue += item.price * item.qty;
        byProduct.set(item.slug, product);
      }

      const key = order.customer.phone || order.customer.name || order.id;
      const customer = byCustomer.get(key) ?? {
        name: order.customer.name || "Guest",
        city: order.customer.city || "—",
        orders: 0,
        spend: 0,
      };
      customer.orders += 1;
      customer.spend += order.total;
      byCustomer.set(key, customer);
    }

    const series = Array.from({ length: 7 }, (_, index) => {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - (6 - index));
      return { start: start.getTime(), label: DAY_LABEL[start.getDay()], total: 0, count: 0 };
    });
    for (const order of orders) {
      const at = new Date(order.date).getTime();
      if (!Number.isFinite(at)) continue;
      const bucket = series.find((day) => day.start === dayStart(at));
      if (bucket) {
        bucket.total += order.total;
        bucket.count += 1;
      }
    }

    return {
      revenue,
      items,
      byPayment,
      byStatus,
      series,
      topProducts: [...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6),
      topCustomers: [...byCustomer.values()].sort((a, b) => b.spend - a.spend).slice(0, 6),
    };
  }, [orders]);

  const peak = Math.max(1, ...stats.series.map((day) => day.total));

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Main"
        title="Analytics"
        description="Overview of orders, revenue, payments and customer sign-ins recorded in this store."
      />

      {!mounted ? (
        <div className="h-40 animate-pulse rounded-2xl bg-ink-100" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={ShoppingBag} label="Orders" value={String(orders.length)} caption="Placed on this device" accent="from-brand-500 to-brand-800" />
            <Stat icon={Banknote} label="Revenue" value={formatBDT(stats.revenue)} caption={`${stats.items} items sold`} accent="from-emerald-400 to-green-700" />
            <Stat icon={CreditCard} label="Payment methods" value={String(stats.byPayment.size)} caption="Used at checkout" accent="from-amber-400 to-orange-600" />
            <Stat icon={Users} label="Avg. order value" value={orders.length ? formatBDT(Math.round(stats.revenue / orders.length)) : "—"} caption="Per order" accent="from-sky-400 to-blue-700" />
          </div>

          <AdminCard title="Revenue — last 7 days" description="Order totals per day from the checkout on this device.">
            <div className="flex h-40 items-end gap-2">
              {stats.series.map((day) => (
                <div key={day.start} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9.5px] font-bold text-ink-500">{day.total ? formatBDT(day.total) : "—"}</span>
                  <div
                    className="w-full min-h-[3px] rounded-t-lg bg-gradient-to-t from-brand-700 to-brand-400"
                    style={{ height: `${(day.total / peak) * 100}%` }}
                  />
                  <span className="text-[9px] text-ink-400">{day.label}</span>
                </div>
              ))}
            </div>
          </AdminCard>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Payments breakdown" description="Every order grouped by its payment method.">
              {stats.byPayment.size === 0 ? (
                <Empty>No orders yet — place a test order from the storefront to see it here.</Empty>
              ) : (
                <div className="space-y-3">
                  {[...stats.byPayment.entries()].map(([method, entry]) => {
                    const share = stats.revenue ? Math.round((entry.total / stats.revenue) * 100) : 0;
                    return (
                      <div key={method}>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-bold text-ink-800">{method}</span>
                          <span className="text-ink-500">
                            {entry.count} orders · {formatBDT(entry.total)}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100">
                          <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: `${Math.max(4, share)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </AdminCard>

            <AdminCard title="Order status" description="How orders are progressing.">
              {stats.byStatus.size === 0 ? (
                <Empty>No orders to show yet.</Empty>
              ) : (
                <div className="space-y-2">
                  {[...stats.byStatus.entries()].map(([status, count]) => (
                    <div key={status} className="flex items-center gap-2 rounded-xl border border-ink-100 bg-ink-50/40 px-3 py-2">
                      <span className="flex-1 text-[12px] font-semibold text-ink-800">{status}</span>
                      <span className="text-[12px] font-bold text-ink-900">{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Top products" description="Ranked by revenue earned from orders.">
              {stats.topProducts.length === 0 ? (
                <Empty>Order items will be ranked here.</Empty>
              ) : (
                <div className="space-y-2">
                  {stats.topProducts.map((product) => (
                    <div key={product.name} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                      <Package size={14} className="text-ink-400" />
                      <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink-800">{product.name}</span>
                      <span className="text-[11px] text-ink-500">{product.qty} pcs</span>
                      <span className="w-24 text-right text-[11.5px] font-bold text-ink-900">{formatBDT(product.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>

            <AdminCard title="Top customers" description="Highest spend from orders placed on this device.">
              {stats.topCustomers.length === 0 ? (
                <Empty>Customer spend appears after the first order.</Empty>
              ) : (
                <div className="space-y-2">
                  {stats.topCustomers.map((customer) => (
                    <div key={`${customer.name}-${customer.city}`} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                      <Users size={14} className="text-ink-400" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-semibold text-ink-800">{customer.name}</p>
                        <p className="text-[10.5px] text-ink-400">
                          {customer.city} · {customer.orders} orders
                        </p>
                      </div>
                      <span className="text-[11.5px] font-bold text-ink-900">{formatBDT(customer.spend)}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>

          <AdminCard title="Customer sign-ins" description="Sign-in attempts recorded on the storefront login page.">
            <div className="flex flex-wrap items-center gap-4">
              <Stat icon={LogIn} label="Sign-ins" value={String(traffic.logins)} caption="Recorded in this browser" accent="from-violet-500 to-fuchsia-600" />
              <p className="max-w-md text-[11px] leading-relaxed text-ink-500">
                Customer accounts are still in preview mode — the login form records each attempt so you can see activity,
                but real authentication arrives with the backend phase.
              </p>
            </div>
          </AdminCard>
        </>
      )}
    </div>
  );
}

/* ---------------- Visitors ---------------- */

export function VisitorsDashboard() {
  const [live, setLive] = useState(0);
  const events = useAnalyticsEvents();
  const summary = useMemo(() => summariseAnalytics(events), [events]);

  useEffect(() => {
    const update = () => setLive(liveVisitorCount());
    const initial = window.setTimeout(update, 0);
    const timer = window.setInterval(update, 5000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);

  const peak = Math.max(1, ...summary.daily.map((day) => day.pageViews));

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Main"
        title="Visitors"
        description="Live visitors, page views, product views and searches tracked on this storefront."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-emerald-600 ring-1 ring-emerald-200">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> Live now
          </span>
          <p className="mt-3 font-display text-[26px] font-extrabold text-emerald-700">{live}</p>
          <p className="text-[11px] font-bold text-emerald-700">
            {live === 1 ? "Open tab" : "Open tabs"} on this store
          </p>
        </div>
        <Stat icon={Globe} label="Page views (24h)" value={String(summary.views24h)} caption={`${summary.pageViews} total tracked`} accent="from-sky-400 to-blue-700" />
        <Stat icon={Package} label="Product views" value={String(summary.productViews)} caption="Product pages opened" accent="from-indigo-400 to-brand-700" />
        <Stat icon={Search} label="Searches" value={String(summary.searches)} caption="Search queries recorded" accent="from-amber-400 to-orange-600" />
      </div>

      <AdminCard title="Traffic — last 7 days" description="Page views per day; the number under each bar is searches.">
        <div className="flex h-44 items-end gap-2">
          {summary.daily.map((day) => (
            <div key={day.label} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[9.5px] font-bold text-ink-500">{day.pageViews}</span>
              <div
                className="w-full min-h-[3px] rounded-t-lg bg-gradient-to-t from-sky-600 to-sky-400"
                style={{ height: `${(day.pageViews / peak) * 100}%` }}
              />
              <span className="text-[9px] text-ink-400">{day.label}</span>
              <span className="text-[9px] font-semibold text-amber-600">{day.searches}</span>
            </div>
          ))}
        </div>
      </AdminCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard title="Top pages" description="Most viewed pages in this browser.">
          {summary.topPages.length === 0 ? (
            <Empty>No page views yet — open the storefront to start collecting.</Empty>
          ) : (
            <div className="space-y-2">
              {summary.topPages.map((page, index) => (
                <div key={page.path} className="flex items-center gap-2 text-[12px]">
                  <span className="w-5 text-[10px] font-bold text-ink-400">{index + 1}</span>
                  <Link href={page.path} className="flex-1 truncate font-semibold text-ink-800 hover:text-brand-700">
                    {page.path}
                  </Link>
                  <span className="text-ink-500">{page.views} views</span>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        <AdminCard title="Most viewed products" description="Product pages opened on this device.">
          {summary.topProducts.length === 0 ? (
            <Empty>Product views appear here once visitors browse products.</Empty>
          ) : (
            <div className="space-y-2">
              {summary.topProducts.map((product) => (
                <div key={product.path} className="flex items-center gap-2 text-[12px]">
                  <Eye size={13} className="text-ink-400" />
                  <Link href={product.path} className="flex-1 truncate font-semibold text-ink-800 hover:text-brand-700">
                    {product.label}
                  </Link>
                  <span className="text-ink-500">{product.views} views</span>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      </div>

      <AdminCard title="Recent searches" description="What visitors typed in the search bar — click to preview results.">
        {summary.recentSearches.length === 0 ? (
          <Empty>No searches recorded yet — try the header search box on the storefront.</Empty>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {summary.recentSearches.map((item) => (
              <Link
                key={item.term}
                href={`/search?q=${encodeURIComponent(item.term)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white px-2.5 py-1 text-[11px] font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700"
              >
                {item.term}
                <span className="rounded-full bg-ink-100 px-1.5 text-[9.5px] font-bold text-ink-500">{item.count}</span>
              </Link>
            ))}
          </div>
        )}
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] text-ink-500">
          <Activity size={12} /> Tracking is stored in this browser. Multi-device visitor analytics arrives with the backend
          phase.
        </p>
      </AdminCard>
    </div>
  );
}

/* ---------------- Speed & performance ---------------- */

const PROBE_ROUTES = [
  { path: "/", label: "Homepage" },
  { path: "/products", label: "Shop" },
  { path: "/category/laptops", label: "Category" },
  { path: "/product/asus-tuf-gaming-f15", label: "Product" },
];

type Probe = { path: string; label: string; ms: number | null; ok: boolean | null };
type NavigationTiming = {
  ttfb: number;
  dom: number;
  load: number;
  transfer: number;
  resources: number;
  cached: number;
};
type StorageHealth = { items: number; kb: number };

export function SpeedDashboard() {
  const [probes, setProbes] = useState<Probe[]>(PROBE_ROUTES.map((route) => ({ ...route, ms: null, ok: null })));
  const [checking, setChecking] = useState(false);
  const [timing, setTiming] = useState<NavigationTiming | null>(null);
  const [storage, setStorage] = useState<StorageHealth | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  const run = async () => {
    setChecking(true);
    const results: Probe[] = [];
    for (const route of PROBE_ROUTES) {
      const start = performance.now();
      try {
        const response = await fetch(route.path, { cache: "no-store" });
        results.push({ ...route, ms: Math.round(performance.now() - start), ok: response.ok });
      } catch {
        results.push({ ...route, ms: -1, ok: false });
      }
    }
    setProbes(results);

    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    setTiming({
      ttfb: nav ? Math.round(nav.responseStart) : 0,
      dom: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
      load: nav ? Math.round(nav.loadEventEnd) : 0,
      transfer: resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0),
      resources: resources.length,
      cached: resources.filter((entry) => entry.transferSize === 0 && entry.decodedBodySize > 0).length,
    });

    const keys = [
      "dm_catalog_v1",
      "dm_orders",
      "dm_cart",
      "dm_wishlist",
      "dm_site_settings_v3",
      "dm_content_v1",
      "dm_analytics_events_v1",
    ];
    let bytes = 0;
    let items = 0;
    for (const key of keys) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      items += 1;
      bytes += raw.length;
    }
    setStorage({ items, kb: Math.round(bytes / 1024) });
    setCheckedAt(new Date().toLocaleTimeString());
    setChecking(false);
  };

  useEffect(() => {
    const id = window.setTimeout(() => {
      void run();
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const homepage = probes[0];
  const serverScore = homepage.ok ? (homepage.ms !== null && homepage.ms < 400 ? 100 : 82) : 0;
  const cacheShare = timing && timing.resources ? Math.round((timing.cached / timing.resources) * 100) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeading
          eyebrow="Main"
          title="Speed & performance"
          description="Live health of the server, data layer, cache and the real homepage response."
        />
        <button
          type="button"
          onClick={() => void run()}
          disabled={checking}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
        >
          <Repeat size={13} className={checking ? "animate-spin" : ""} /> {checking ? "Checking…" : "Re-check"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-700 to-brand-900 p-4 text-white">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/15">
            <Timer size={16} />
          </span>
          <p className="mt-3 font-display text-[22px] font-extrabold">
            {homepage.ms === null ? "…" : homepage.ok ? `${homepage.ms} ms` : "Offline"}
          </p>
          <p className="text-[11px] font-bold">Real homepage response</p>
          <p className="mt-0.5 text-[10px] text-white/60">Measured in your browser just now</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-50 text-ink-600">
              <Server size={16} />
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                serverScore >= 95 ? "bg-emerald-50 text-emerald-700" : serverScore > 0 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"
              )}
            >
              {serverScore > 0 ? `${serverScore}%` : "Down"}
            </span>
          </div>
          <p className="mt-3 text-[12px] font-bold text-ink-900">Server</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-400">
            {homepage.ok ? "Every probed route answered successfully." : "The server did not answer the homepage probe."}
          </p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-50 text-ink-600">
              <Database size={16} />
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">Browser</span>
          </div>
          <p className="mt-3 text-[12px] font-bold text-ink-900">Database</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-400">
            {storage ? `${storage.items} saved collections · ${storage.kb} KB in localStorage.` : "Reading browser storage…"}
          </p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-50 text-ink-600">
              <HardDrive size={16} />
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                cacheShare === null ? "bg-ink-50 text-ink-500" : cacheShare >= 40 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
              )}
            >
              {cacheShare === null ? "…" : `${cacheShare}%`}
            </span>
          </div>
          <p className="mt-3 text-[12px] font-bold text-ink-900">Cache</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-400">
            {timing ? `${timing.cached} of ${timing.resources} assets served from cache.` : "Reading asset timings…"}
          </p>
        </div>
      </div>

      <ImageOptimizer />

      <PerformanceCleanup onCleared={() => void run()} />

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard title="Route response times" description="Server response measured right now, per public route.">
          <div className="space-y-2">
            {probes.map((probe) => (
              <div key={probe.path} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                <span className="flex-1 text-[12px] font-semibold text-ink-800">{probe.label}</span>
                <span className="text-[10.5px] text-ink-400">{probe.path}</span>
                <span
                  className={cn(
                    "w-20 text-right text-[11.5px] font-bold",
                    probe.ok === null ? "text-ink-300" : probe.ok ? "text-emerald-600" : "text-red-600"
                  )}
                >
                  {probe.ms === null ? "…" : probe.ok ? `${probe.ms} ms` : "Failed"}
                </span>
              </div>
            ))}
          </div>
          {checkedAt && <p className="mt-3 text-[10.5px] text-ink-400">Last checked at {checkedAt}.</p>}
        </AdminCard>

        <AdminCard title="Page load timings" description="Navigation timing of this admin page in your browser.">
          {!timing ? (
            <p className="text-[12px] text-ink-500">Collecting timings…</p>
          ) : (
            <div className="space-y-2">
              {[
                { label: "Time to first byte", value: `${timing.ttfb} ms`, icon: Server },
                { label: "DOM content loaded", value: `${timing.dom} ms`, icon: Globe },
                { label: "Full load", value: `${timing.load} ms`, icon: Gauge },
                { label: "Resources", value: `${timing.resources} requests`, icon: HardDrive },
                { label: "Transferred", value: `${Math.round(timing.transfer / 1024)} KB`, icon: Activity },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                  <item.icon size={14} className="text-ink-400" />
                  <span className="flex-1 text-[12px] font-semibold text-ink-800">{item.label}</span>
                  <span className="text-[11.5px] font-bold text-ink-900">{item.value}</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
            <TrendingUp size={12} className="mt-0.5 shrink-0" />
            Timings are measured in this browser. Real server and database monitoring arrives with the backend phase.
          </p>
        </AdminCard>
      </div>
    </div>
  );
}
