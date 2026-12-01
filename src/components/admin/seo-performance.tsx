"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Gauge,
  Globe,
  Link2,
  MapPin,
  MousePointerClick,
  Plus,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { SeoPerformance, SeoSnapshot } from "@/lib/server/seo-performance";
import { AdminCard, AdminInput } from "./ui";
import { DateRangeControls, DEFAULT_RANGE_30, rangeQuery, type DateRangeValue } from "./date-range";
import { cn } from "@/lib/utils";

function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    if (!url) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reload when the requested URL changes
    setLoading(true);
    apiFetch<T>(url)
      .then((body) => {
        if (!cancelled) {
          setData(body);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load the SEO report.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);
  return { data, loading, error };
}

const fmt = (value: number) => value.toLocaleString("en-US");

const healthTone = (value: number) =>
  value >= 80 ? "text-emerald-600" : value >= 60 ? "text-amber-600" : "text-red-600";

const probeTone = (ms: number, ok: boolean) =>
  !ok ? "bg-red-50 text-red-700 ring-red-200" : ms < 800 ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : ms < 1800 ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-red-50 text-red-700 ring-red-200";

const delta = (current: number | null, previous: number | null) => {
  if (current === null || previous === null || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
};

type NumberKey =
  | "organicSessions"
  | "clicks"
  | "impressions"
  | "avgPosition"
  | "domainAuthority"
  | "backlinks"
  | "referringDomains"
  | "newBacklinks"
  | "lostBacklinks"
  | "gmbViews"
  | "gmbCalls";

const SNAPSHOT_FIELDS: { key: NumberKey; label: string; hint: string }[] = [
  { key: "organicSessions", label: "Organic sessions", hint: "GA4: sessions from google / organic" },
  { key: "clicks", label: "Search clicks", hint: "Search Console clicks" },
  { key: "impressions", label: "Impressions", hint: "Search Console impressions" },
  { key: "avgPosition", label: "Average position", hint: "e.g. 12.4" },
  { key: "domainAuthority", label: "Domain authority", hint: "Moz DA or Ahrefs DR (0–100)" },
  { key: "backlinks", label: "Total backlinks", hint: "All external links" },
  { key: "referringDomains", label: "Referring domains", hint: "Distinct linking websites" },
  { key: "newBacklinks", label: "New backlinks", hint: "Gained this month" },
  { key: "lostBacklinks", label: "Lost backlinks", hint: "Lost this month" },
  { key: "gmbViews", label: "GMB profile views", hint: "Google Business Profile" },
  { key: "gmbCalls", label: "GMB calls", hint: "Calls from your profile" },
];

const emptyForm = (): Record<string, string> => ({
  at: new Date().toISOString().slice(0, 10),
  note: "",
  keywordsText: "",
  organicSessions: "",
  clicks: "",
  impressions: "",
  avgPosition: "",
  domainAuthority: "",
  backlinks: "",
  referringDomains: "",
  newBacklinks: "",
  lostBacklinks: "",
  gmbViews: "",
  gmbCalls: "",
});

export function SeoPerformanceDashboard() {
  const [range, setRange] = useState<DateRangeValue>(DEFAULT_RANGE_30);
  const [tick, setTick] = useState(0);
  const { data, loading, error } = useApi<SeoPerformance>(`/api/admin/seo-performance?${rangeQuery(range)}&t=${tick}`);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const setField = (key: string, value: string) => setForm((previous) => ({ ...previous, [key]: value }));

  const saveSnapshot = async () => {
    setSaving(true);
    setNotice("");
    const keywords = form.keywordsText
      .split("\n")
      .map((line) => line.split("|").map((part) => part.trim()))
      .filter((parts) => parts[0])
      .map((parts) => ({ query: parts[0], position: Number(parts[1] ?? 0), clicks: Number(parts[2] ?? 0) }));
    const numbers = Object.fromEntries(
      SNAPSHOT_FIELDS.map((field) => [field.key, Number(form[field.key] || 0)])
    );
    try {
      await apiFetch("/api/admin/seo-performance", {
        method: "POST",
        body: JSON.stringify({
          action: "save-snapshot",
          snapshot: { at: form.at, note: form.note, keywords, ...numbers },
        }),
      });
      setNotice("Snapshot saved. Search metrics and authority numbers now use these values.");
      setForm(emptyForm());
      setFormOpen(false);
      setTick((value) => value + 1);
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Could not save the snapshot.");
    } finally {
      setSaving(false);
    }
  };

  const snapshot: SeoSnapshot | null = data?.source.snapshot ?? null;
  const previous: SeoSnapshot | null = data?.source.snapshots[1] ?? null;
  const clicksDelta = data ? delta(data.totals.organicClicks, data.totals.prevClicks) : null;
  const impressionsDelta = data ? delta(data.totals.impressions, data.totals.prevImpressions) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Search</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">SEO performance</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Technical health, search rankings, keywords and authority in one place. Google numbers come from Search Console
            when connected; otherwise add a monthly snapshot below. On-site figures are measured from the live store.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/seo"
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-bold text-ink-700 transition hover:bg-ink-50"
          >
            <FileSearch size={13} /> SEO settings
          </Link>
          <button
            type="button"
            onClick={() => setFormOpen((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-brand-500 px-3 py-2 text-[11.5px] font-bold text-white transition hover:from-brand-700 hover:to-brand-600"
          >
            <Plus size={13} /> {formOpen ? "Hide snapshot form" : "Add monthly snapshot"}
          </button>
        </div>
      </div>

      <DateRangeControls value={range} onChange={setRange} showGranularity={false} />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-100 bg-white px-3 py-2 text-[11px]">
        {data?.source.gsc ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-1 font-bold text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 size={12} /> Search Console connected
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-1 font-bold text-amber-700 ring-1 ring-amber-200">
            <AlertTriangle size={12} /> Search Console not connected
          </span>
        )}
        <span className="text-ink-500">
          {snapshot
            ? `Manual snapshot dated ${snapshot.at}${previous ? ` · previous ${previous.at}` : ""}`
            : "No manual snapshot yet — add one to show traffic, ranking and authority numbers."}
        </span>
        {!data?.source.gsc && (
          <span className="text-ink-400">
            Add GSC_SERVICE_ACCOUNT_EMAIL, GSC_PRIVATE_KEY and GSC_SITE_URL to .env.local for live Google data.
          </span>
        )}
      </div>

      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-600">{error}</p>}
      {notice && (
        <p className="rounded-xl bg-sky-50 px-3 py-2 text-[12px] font-semibold text-sky-700 ring-1 ring-sky-200">{notice}</p>
      )}

      {formOpen && (
        <AdminCard
          title="Monthly snapshot"
          description="Paste this month's numbers from Google Search Console, GA4, Moz/Ahrefs and your Business Profile. Saved values feed the KPI cards and authority section."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <AdminInput label="Snapshot date" value={form.at} onChange={(value) => setField("at", value)} hint="YYYY-MM-DD" />
            {SNAPSHOT_FIELDS.map((field) => (
              <AdminInput
                key={field.key}
                label={field.label}
                value={form[field.key]}
                onChange={(value) => setField(field.key, value.replace(/[^\d.]/g, ""))}
                hint={field.hint}
                placeholder="0"
              />
            ))}
            <AdminInput label="Note" value={form.note} onChange={(value) => setField("note", value)} placeholder="e.g. November report" className="sm:col-span-2" />
          </div>
          <label className="mt-3 block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
              Tracked keywords — one per line: keyword | position | clicks
            </span>
            <textarea
              value={form.keywordsText}
              onChange={(event) => setField("keywordsText", event.target.value)}
              rows={4}
              placeholder={"asus laptop price in bangladesh | 6 | 128\ngaming pc bangladesh | 11 | 64"}
              className="field w-full text-[12.5px]"
            />
          </label>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveSnapshot()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2 text-[12px] font-bold text-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save snapshot"}
            </button>
            <button
              type="button"
              onClick={() => setForm(emptyForm())}
              className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-600"
            >
              Clear
            </button>
          </div>
        </AdminCard>
      )}

      {loading && !data ? (
        <div className="animate-pulse rounded-2xl bg-ink-100" style={{ height: 180 }} />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-ink-100 bg-white p-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-emerald-400 to-green-700 text-white">
                <ShieldCheck size={16} />
              </span>
              <p className={cn("mt-3 font-display text-[26px] font-extrabold tracking-tight", healthTone(data.totals.technicalHealth))}>
                {data.totals.technicalHealth}%
              </p>
              <p className="text-[11px] font-bold text-ink-700">Website technical health</p>
              <p className="mt-0.5 text-[10px] text-ink-400">Sitemap, robots, meta, links & content</p>
            </div>
            <div className="rounded-2xl border border-ink-100 bg-white p-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-sky-400 to-blue-700 text-white">
                <Globe size={16} />
              </span>
              <p className="mt-3 font-display text-[26px] font-extrabold tracking-tight text-ink-900">
                {data.totals.organicSessions !== null
                  ? fmt(data.totals.organicSessions)
                  : data.totals.organicClicks !== null
                    ? fmt(data.totals.organicClicks)
                    : "—"}
              </p>
              <p className="text-[11px] font-bold text-ink-700">
                {data.totals.organicSessions !== null ? "Organic sessions" : "Organic search clicks"}
              </p>
              <p className="mt-0.5 text-[10px] text-ink-400">
                {data.source.gsc ? "Google Search Console" : snapshot ? `Manual snapshot · ${snapshot.at}` : "Connect GSC or add a snapshot"}
              </p>
            </div>
            <div className="rounded-2xl border border-ink-100 bg-white p-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white">
                <BarChart3 size={16} />
              </span>
              <p className="mt-3 font-display text-[26px] font-extrabold tracking-tight text-ink-900">
                {data.totals.avgPosition !== null ? `#${data.totals.avgPosition.toFixed(1)}` : "—"}
              </p>
              <p className="text-[11px] font-bold text-ink-700">Google ranking</p>
              <p className="mt-0.5 text-[10px] text-ink-400">Average position in search results</p>
            </div>
            <div className="rounded-2xl border border-ink-100 bg-white p-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 text-white">
                <Users size={16} />
              </span>
              <p className="mt-3 font-display text-[26px] font-extrabold tracking-tight text-ink-900">{fmt(data.totals.leads.total)}</p>
              <p className="text-[11px] font-bold text-ink-700">Quality leads</p>
              <p className="mt-0.5 text-[10px] text-ink-400">
                {data.totals.leads.contacts} enquiries · {data.totals.leads.orders} orders in this period
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Search performance" description="Clicks, impressions and click-through rate from Google when connected.">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Impressions", value: data.totals.impressions !== null ? fmt(data.totals.impressions) : "—", change: impressionsDelta },
                  { label: "Clicks", value: data.totals.organicClicks !== null ? fmt(data.totals.organicClicks) : "—", change: clicksDelta },
                  { label: "CTR", value: data.totals.ctr !== null ? `${data.totals.ctr.toFixed(1)}%` : "—", change: null },
                  { label: "Avg position", value: data.totals.avgPosition !== null ? data.totals.avgPosition.toFixed(1) : "—", change: null },
                ].map((tile) => (
                  <div key={tile.label} className="rounded-xl border border-ink-100 bg-ink-50/40 px-3 py-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-400">{tile.label}</p>
                    <p className="mt-1 flex items-center gap-1.5 font-display text-[18px] font-extrabold text-ink-900">
                      {tile.value}
                      {tile.change !== null && (
                        <span className={cn("inline-flex items-center text-[10.5px] font-bold", tile.change >= 0 ? "text-emerald-600" : "text-red-600")}>
                          {tile.change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                          {Math.abs(tile.change)}%
                        </span>
                      )}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-xl border border-ink-100 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-400">Indexed vs submitted URLs</p>
                {data.indexed ? (
                  <p className="mt-1 text-[12.5px] font-semibold text-ink-800">
                    {fmt(data.indexed.indexed)} indexed / {fmt(data.indexed.submitted)} submitted · {data.indexed.count} sitemap
                    {data.indexed.count === 1 ? "" : "s"}
                    {data.indexed.lastSubmitted ? ` · last submitted ${data.indexed.lastSubmitted.slice(0, 10)}` : ""}
                  </p>
                ) : (
                  <p className="mt-1 text-[11.5px] text-ink-500">
                    {fmt(data.audit.submittedUrls)} URLs in your sitemap. Google index counts appear once Search Console is connected.
                  </p>
                )}
              </div>
            </AdminCard>

            <AdminCard title="Core Web Vitals & speed" description="Live server-response probe of key routes (time to first byte, measured now).">
              <div className="space-y-2">
                {data.audit.probes.map((probe) => (
                  <div key={probe.route} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                    <Gauge size={14} className="text-ink-400" />
                    <span className="flex-1 truncate font-mono text-[11.5px] text-ink-700">{probe.route}</span>
                    <span className={cn("rounded-md px-2 py-0.5 text-[10.5px] font-bold ring-1", probeTone(probe.ms, probe.ok))}>
                      {probe.ok ? (probe.ms < 800 ? "Good" : probe.ms < 1800 ? "Needs work" : "Slow") : "Failed"}
                    </span>
                    <span className="w-16 text-right text-[11px] text-ink-500">{probe.ok ? `${probe.ms} ms` : "—"}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10.5px] leading-relaxed text-ink-400">
                Field Core Web Vitals (LCP, INP, CLS) come from the Chrome UX report for your domain once Search Console access
                is connected. These probes catch server slowness instantly.
              </p>
            </AdminCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard
              title="Top ranking keywords"
              description={
                data.source.gsc
                  ? "Queries by clicks in this period, with position change against the previous period."
                  : snapshot?.keywords.length
                    ? `Tracked keywords from the ${snapshot.at} snapshot.`
                    : "Internal storefront searches in this period — connect Search Console for real Google keywords."
              }
            >
              {data.keywords.length === 0 ? (
                <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
                  No keyword data yet. Add a snapshot with tracked keywords or connect Search Console.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {data.keywords.map((keyword, index) => {
                    const change =
                      keyword.prevPosition !== undefined && keyword.prevPosition !== null && keyword.position !== null
                        ? keyword.prevPosition - keyword.position
                        : null;
                    return (
                      <div key={`${keyword.query}-${index}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] odd:bg-ink-50/60">
                        <span className="w-5 text-[10px] font-bold text-ink-400">{index + 1}</span>
                        <span className="min-w-0 flex-1 truncate font-semibold text-ink-800">{keyword.query}</span>
                        {keyword.position !== null && (
                          <span className="text-[10.5px] text-ink-500">#{keyword.position.toFixed(1)}</span>
                        )}
                        {change !== null && change !== 0 && (
                          <span className={cn("inline-flex items-center text-[10px] font-bold", change > 0 ? "text-emerald-600" : "text-red-600")}>
                            {change > 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                            {Math.abs(Math.round(change))}
                          </span>
                        )}
                        <span className="w-14 text-right text-[10.5px] font-bold text-ink-600">{fmt(keyword.clicks)} clicks</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </AdminCard>

            <AdminCard title="Top performing pages" description={data.source.gsc ? "Pages with the most organic clicks." : "Most viewed storefront pages in this period."}>
              {data.topPages.length === 0 ? (
                <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
                  Traffic will list here once visitors browse with tracking enabled.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {data.topPages.slice(0, 12).map((page: { path: string; clicks: number }) => (
                    <div key={page.path} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] odd:bg-ink-50/60">
                      <Link href={page.path} className="min-w-0 flex-1 truncate font-semibold text-ink-700 hover:text-brand-700">
                        {page.path}
                      </Link>
                      <span className="text-[10.5px] text-ink-500">{fmt(page.clicks)} {data.source.gsc ? "clicks" : "views"}</span>
                    </div>
                  ))}
                  {data.declining.length > 0 && (
                    <div className="mt-2 rounded-xl border border-red-100 bg-red-50/60 px-3 py-2">
                      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-red-600">
                        <TrendingUp size={11} className="rotate-180" /> Declining pages — update these
                      </p>
                      {data.declining.slice(0, 4).map((page) => (
                        <p key={page.path} className="mt-1 flex items-center gap-2 text-[11px] text-red-700">
                          <span className="min-w-0 flex-1 truncate">{page.path}</span>
                          <span className="font-bold">
                            {page.prevClicks} → {page.clicks} clicks
                          </span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </AdminCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Technical & indexing" description="Live checks run on the server each time this page loads.">
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                  {data.audit.sitemap.ok ? <CheckCircle2 size={14} className="text-emerald-600" /> : <XCircle size={14} className="text-red-600" />}
                  <span className="flex-1 text-[12px] font-semibold text-ink-800">Sitemap.xml</span>
                  <span className="text-[11px] text-ink-500">
                    {data.audit.sitemap.ok ? `${fmt(data.audit.sitemap.urls)} URLs · ${data.audit.sitemap.ms} ms` : "Not reachable"}
                  </span>
                  <a href="/sitemap.xml" target="_blank" rel="noopener" className="text-ink-400 hover:text-brand-700" aria-label="Open sitemap">
                    <ExternalLink size={12} />
                  </a>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                  {data.audit.robots.ok ? <CheckCircle2 size={14} className="text-emerald-600" /> : <XCircle size={14} className="text-red-600" />}
                  <span className="flex-1 text-[12px] font-semibold text-ink-800">Robots.txt</span>
                  <span className="text-[11px] text-ink-500">{data.audit.robots.ok ? `${data.audit.robots.ms} ms` : "Not reachable"}</span>
                  <a href="/robots.txt" target="_blank" rel="noopener" className="text-ink-400 hover:text-brand-700" aria-label="Open robots.txt">
                    <ExternalLink size={12} />
                  </a>
                </div>
                <div className="rounded-xl border border-ink-100 px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-400">Meta tag coverage</p>
                  <div className="mt-1 flex items-center gap-3 text-[12px] font-semibold text-ink-800">
                    <span>Titles {data.audit.meta.titleCoverage}%</span>
                    <span>Descriptions {data.audit.meta.descriptionCoverage}%</span>
                    <span className="text-[10.5px] font-normal text-ink-400">{data.audit.meta.checked} pages checked</span>
                  </div>
                </div>
                <div className="rounded-xl border border-ink-100 px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-400">Broken internal links</p>
                  <p className="mt-1 text-[12px] font-semibold text-ink-800">
                    {data.audit.brokenLinks.length === 0 ? "None found ✓" : `${data.audit.brokenLinks.length} link${data.audit.brokenLinks.length === 1 ? "" : "s"} need attention`}
                  </p>
                  {data.audit.brokenLinks.slice(0, 6).map((link) => (
                    <p key={`${link.href}-${link.source}`} className="mt-1 flex items-center gap-1.5 text-[11px] text-red-700">
                      <Link2 size={11} />
                      <span className="font-mono">{link.href}</span>
                      <span className="truncate text-ink-400">· {link.source}</span>
                    </p>
                  ))}
                </div>
              </div>
            </AdminCard>

            <AdminCard title="Content optimisation score" description="Lowest-scoring products and pages — fix titles, descriptions and images to climb.">
              {data.audit.contentScores.length === 0 ? (
                <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
                  Nothing scored yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-ink-500">
                    Site average <span className="font-bold text-ink-800">{data.audit.contentAverage}/100</span> across{" "}
                    {fmt(data.audit.meta.checked)} products and pages.
                  </p>
                  {data.audit.contentScores.map((entry) => (
                    <div key={entry.path}>
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <Link href={entry.path} className="min-w-0 flex-1 truncate font-semibold text-ink-800 hover:text-brand-700">
                          {entry.label}
                        </Link>
                        <span className={cn("font-bold", entry.score >= 80 ? "text-emerald-600" : entry.score >= 60 ? "text-amber-600" : "text-red-600")}>
                          {entry.score}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100">
                        <div
                          className={cn("h-full rounded-full", entry.score >= 80 ? "bg-emerald-500" : entry.score >= 60 ? "bg-amber-500" : "bg-red-500")}
                          style={{ width: `${Math.max(4, entry.score)}%` }}
                        />
                      </div>
                      {entry.issues.length > 0 && <p className="mt-0.5 text-[10px] text-ink-400">{entry.issues.join(" · ")}</p>}
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Missing meta alerts" description="Pages where the title, description or image alt text needs work.">
              {data.audit.meta.weak.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-[12px] font-semibold text-emerald-700">
                  <CheckCircle2 size={14} /> Every product and page has a title and description.
                </div>
              ) : (
                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {data.audit.meta.weak.map((entry) => (
                    <div key={entry.path} className="rounded-lg px-2 py-1.5 text-[11.5px] odd:bg-ink-50/60">
                      <div className="flex items-center gap-2">
                        <Search size={11} className="shrink-0 text-amber-500" />
                        <Link href={entry.path} className="min-w-0 flex-1 truncate font-semibold text-ink-800 hover:text-brand-700">
                          {entry.label}
                        </Link>
                        <Link href="/admin/products" className="text-[10px] font-bold text-brand-700 hover:underline">
                          Fix
                        </Link>
                      </div>
                      <p className="ml-[18px] text-[10px] text-ink-400">{entry.issues.join(" · ")}</p>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>

            <AdminCard title="Authority & local search" description="Domain strength, backlinks and Google Business Profile performance.">
              {snapshot ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "Domain authority", value: snapshot.domainAuthority ? String(snapshot.domainAuthority) : "—", icon: ShieldCheck, prev: previous?.domainAuthority },
                      { label: "Referring domains", value: snapshot.referringDomains ? fmt(snapshot.referringDomains) : "—", icon: Globe, prev: previous?.referringDomains },
                      { label: "Total backlinks", value: snapshot.backlinks ? fmt(snapshot.backlinks) : "—", icon: Link2, prev: previous?.backlinks },
                      { label: "New / lost links", value: `${fmt(snapshot.newBacklinks)} / ${fmt(snapshot.lostBacklinks)}`, icon: TrendingUp, prev: undefined },
                      { label: "GMB views", value: snapshot.gmbViews ? fmt(snapshot.gmbViews) : "—", icon: MousePointerClick, prev: previous?.gmbViews },
                      { label: "GMB calls", value: snapshot.gmbCalls ? fmt(snapshot.gmbCalls) : "—", icon: MapPin, prev: previous?.gmbCalls },
                    ].map((tile) => {
                      const Icon = tile.icon;
                      const change = typeof tile.prev === "number" ? delta(Number(tile.value.replace(/[^\d.]/g, "")) || null, tile.prev) : null;
                      return (
                        <div key={tile.label} className="rounded-xl border border-ink-100 bg-ink-50/40 px-3 py-2.5">
                          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-ink-400">
                            <Icon size={11} /> {tile.label}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 font-display text-[16px] font-extrabold text-ink-900">
                            {tile.value}
                            {change !== null && change !== 0 && (
                              <span className={cn("text-[10px] font-bold", change > 0 ? "text-emerald-600" : "text-red-600")}>
                                {change > 0 ? "+" : ""}
                                {change}%
                              </span>
                            )}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-[10.5px] text-ink-400">
                    From the {snapshot.at} snapshot{snapshot.note ? ` — ${snapshot.note}` : ""}. Domain authority and backlink
                    counts come from Moz/Ahrefs and cannot be measured from the site itself.
                  </p>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center">
                  <p className="text-[12px] font-semibold text-ink-600">No authority data yet.</p>
                  <p className="mt-1 text-[11px] text-ink-500">
                    Add a monthly snapshot with your Moz/Ahrefs domain authority, backlinks and Google Business Profile numbers.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFormOpen(true)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    <Plus size={12} /> Add snapshot
                  </button>
                </div>
              )}
            </AdminCard>
          </div>

          <p className="text-[10.5px] text-ink-400">
            Report generated {new Date(data.fetchedAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}.
            {data.internalSearches.length > 0 && (
              <> Most searched on-site: {data.internalSearches.slice(0, 5).map((term) => `“${term.label}” (${term.count})`).join(", ")}.</>
            )}
          </p>
        </>
      ) : null}
    </div>
  );
}
