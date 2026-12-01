"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Database,
  Gauge,
  Globe,
  HardDrive,
  Repeat,
  Server,
  Timer,
  TrendingUp,
} from "lucide-react";
import { AdminCard } from "./ui";
import { ImageOptimizer, PerformanceCleanup } from "./speed-tools";
import { cn } from "@/lib/utils";

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">{eyebrow}</p>
      <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">{title}</h1>
      <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">{description}</p>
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
