"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Ban,
  Banknote,
  CreditCard,
  Eye,
  Gift,
  Globe,
  Lock,
  MapPin,
  Package,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Unlock,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { formatBDT } from "@/lib/data";
import type { ReportGranularity, ReportsPayload } from "@/lib/reports";
import { DEFAULT_POINT_SETTINGS, type PointSettings } from "@/lib/points";
import type { VisitOverview } from "@/lib/server/visits";
import type { BlockedIp, SecurityEventType, SecurityOverview } from "@/lib/server/security";
import { AdminCard, AdminInput } from "./ui";
import { DateRangeControls, DEFAULT_RANGE_30, DEFAULT_RANGE_7, rangeQuery, type DateRangeValue } from "./date-range";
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
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load this report.");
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

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">{eyebrow}</p>
      <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">{title}</h1>
      <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">{description}</p>
    </div>
  );
}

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

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
      {children}
    </p>
  );
}

function Loading({ height = 160 }: { height?: number }) {
  return <div className="animate-pulse rounded-2xl bg-ink-100" style={{ height }} />;
}

function ErrorLine({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-600">{children}</p>;
}

const timeLabel = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

/* ---------------- Analytics ---------------- */

export function AnalyticsDashboard() {
  const [range, setRange] = useState<DateRangeValue>(DEFAULT_RANGE_30);
  const { data, loading, error } = useApi<ReportsPayload>(`/api/admin/reports?${rangeQuery(range)}`);
  const peak = Math.max(1, ...(data?.orders.series.map((point) => point.revenue) ?? [1]));
  const methodTotal = data?.payments.methods.reduce((sum, method) => sum + method.total, 0) ?? 0;

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Main"
        title="Analytics"
        description="Orders, revenue, payments and customers for the selected period — all numbers come from the live store database."
      />
      <DateRangeControls value={range} onChange={setRange} />
      {error && <ErrorLine>{error}</ErrorLine>}

      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={ShoppingBag} label="Orders" value={String(data.orders.count)} caption={`${data.orders.cancelled} cancelled / returned`} accent="from-brand-500 to-brand-800" />
            <Stat icon={Banknote} label="Revenue" value={formatBDT(data.orders.revenue)} caption={`${data.orders.items} items sold`} accent="from-emerald-400 to-green-700" />
            <Stat icon={CreditCard} label="Average order" value={data.orders.avg ? formatBDT(data.orders.avg) : "—"} caption="Per completed order" accent="from-amber-400 to-orange-600" />
            <Stat icon={Users} label="Customers" value={String(data.customers)} caption="Registered accounts" accent="from-sky-400 to-blue-700" />
          </div>

          <AdminCard title="Revenue trend" description="Order totals per period; cancelled and returned orders are excluded.">
            <div className="flex h-44 items-end gap-2">
              {data.orders.series.map((point) => (
                <div key={point.key} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9px] font-bold text-ink-500">{point.revenue ? formatBDT(point.revenue) : "—"}</span>
                  <div
                    className="w-full min-h-[3px] rounded-t-lg bg-gradient-to-t from-brand-700 to-brand-400"
                    style={{ height: `${(point.revenue / peak) * 100}%` }}
                  />
                  <span className="text-[9px] text-ink-400">{point.label}</span>
                  <span className="text-[9px] font-semibold text-ink-500">{point.orders} ord</span>
                </div>
              ))}
            </div>
          </AdminCard>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Payment methods" description="Share of revenue by how customers paid.">
              {data.payments.methods.length === 0 ? (
                <Empty>No paid orders in this period.</Empty>
              ) : (
                <div className="space-y-3">
                  {data.payments.methods.map((method) => {
                    const share = methodTotal ? Math.round((method.total / methodTotal) * 100) : 0;
                    return (
                      <div key={method.key}>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-bold text-ink-800">{method.label}</span>
                          <span className="text-ink-500">
                            {method.count} orders · {formatBDT(method.total)}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100">
                          <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: `${Math.max(4, share)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                  <Link href="/admin/payments" className="inline-block text-[11px] font-bold text-brand-700 hover:underline">
                    Open the payment dashboard →
                  </Link>
                </div>
              )}
            </AdminCard>

            <AdminCard title="Order status" description="Where orders currently sit.">
              {data.orders.statuses.length === 0 ? (
                <Empty>No orders in this period.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.orders.statuses.map((entry) => (
                    <div key={entry.status} className="flex items-center gap-2 rounded-xl border border-ink-100 bg-ink-50/40 px-3 py-2">
                      <span className="flex-1 text-[12px] font-semibold capitalize text-ink-800">{entry.status}</span>
                      <span className="text-[12px] font-bold text-ink-900">{entry.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Top products" description="Ranked by revenue in this period.">
              {data.orders.topProducts.length === 0 ? (
                <Empty>Product sales will rank here.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.orders.topProducts.map((product) => (
                    <div key={product.slug} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                      <Package size={14} className="text-ink-400" />
                      <Link href={`/product/${product.slug}`} className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink-800 hover:text-brand-700">
                        {product.name}
                      </Link>
                      <span className="text-[11px] text-ink-500">{product.qty} pcs</span>
                      <span className="w-24 text-right text-[11.5px] font-bold text-ink-900">{formatBDT(product.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>

            <AdminCard title="Top customers" description="Highest spend in this period.">
              {data.orders.topCustomers.length === 0 ? (
                <Empty>Customer spend appears after the first order.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.orders.topCustomers.map((customer) => (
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

          <AdminCard title="Reward points earned" description="Points issued to customers from orders in this period.">
            <div className="flex flex-wrap items-center gap-4">
              <Stat icon={Gift} label="Points issued" value={data.points.issued.toLocaleString("en-US")} caption={`${data.points.orders} orders earned points`} accent="from-violet-500 to-fuchsia-600" />
              <p className="max-w-md text-[11px] leading-relaxed text-ink-500">
                Point balances and the point-to-Taka value are managed in the points dashboard.{" "}
                <Link href="/admin/points" className="font-bold text-brand-700 hover:underline">
                  Open points dashboard →
                </Link>
              </p>
            </div>
          </AdminCard>
        </>
      ) : null}
    </div>
  );
}

/* ---------------- Visitors ---------------- */

type VisitResponse = VisitOverview & { range: { from: string; to: string; granularity: ReportGranularity } };

export function VisitorsDashboard() {
  const [range, setRange] = useState<DateRangeValue>(DEFAULT_RANGE_7);
  const { data, loading, error } = useApi<VisitResponse>(`/api/admin/visits?${rangeQuery(range)}`);
  const peak = Math.max(1, ...(data?.series.map((point) => point.views) ?? [1]));
  const locationTotal = data?.locations.reduce((sum, entry) => sum + entry.views, 0) ?? 0;

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Main"
        title="Visitors"
        description="Live visitors, page views and locations tracked on the storefront — recorded on the server, so every device counts."
      />
      <DateRangeControls value={range} onChange={setRange} />
      {error && <ErrorLine>{error}</ErrorLine>}

      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-emerald-600 ring-1 ring-emerald-200">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> Live now
              </span>
              <p className="mt-3 font-display text-[26px] font-extrabold text-emerald-700">{data.totals.live}</p>
              <p className="text-[11px] font-bold text-emerald-700">Open sessions</p>
            </div>
            <Stat icon={Globe} label="Page views" value={data.totals.views.toLocaleString("en-US")} caption="In this period" accent="from-sky-400 to-blue-700" />
            <Stat icon={Users} label="Unique sessions" value={data.totals.sessions.toLocaleString("en-US")} caption="Distinct visitors" accent="from-indigo-400 to-brand-700" />
            <Stat icon={Package} label="Product views" value={data.totals.productViews.toLocaleString("en-US")} caption="Product pages opened" accent="from-emerald-400 to-green-700" />
            <Stat icon={Search} label="Searches" value={data.totals.searches.toLocaleString("en-US")} caption="Search queries" accent="from-amber-400 to-orange-600" />
          </div>

          <AdminCard title="Traffic" description="Views per period; the small number is searches.">
            <div className="flex h-44 items-end gap-2">
              {data.series.map((point) => (
                <div key={point.key} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9.5px] font-bold text-ink-500">{point.views}</span>
                  <div
                    className="w-full min-h-[3px] rounded-t-lg bg-gradient-to-t from-sky-600 to-sky-400"
                    style={{ height: `${(point.views / peak) * 100}%` }}
                  />
                  <span className="text-[9px] text-ink-400">{point.label}</span>
                  <span className="text-[9px] font-semibold text-amber-600">{point.searches}</span>
                </div>
              ))}
            </div>
          </AdminCard>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Top pages" description="Most viewed storefront pages.">
              {data.topPages.length === 0 ? (
                <Empty>No page views yet in this period.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.topPages.map((page, index) => (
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

            <AdminCard title="Most viewed products" description="Product pages opened in this period.">
              {data.topProducts.length === 0 ? (
                <Empty>Product views appear once visitors browse products.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.topProducts.map((product) => (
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

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Visitor locations" description="Country and city resolved from the visitor's connection.">
              {data.locations.length === 0 ? (
                <Empty>No location data yet — visits from outside your network will populate this.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.locations.map((entry, index) => (
                    <div key={`${entry.country}-${entry.city}-${index}`} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                      <MapPin size={13} className="text-ink-400" />
                      <span className="flex-1 truncate text-[12px] font-semibold text-ink-800">
                        {entry.city ? `${entry.city}, ` : ""}
                        {entry.country}
                      </span>
                      <span className="text-[11px] text-ink-500">{entry.views} views</span>
                      <span className="w-10 text-right text-[10.5px] font-bold text-ink-400">
                        {locationTotal ? Math.round((entry.views / locationTotal) * 100) : 0}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>

            <AdminCard title="Recent visits" description="Newest page views with their resolved location.">
              {data.recent.length === 0 ? (
                <Empty>Visits will appear here as customers browse.</Empty>
              ) : (
                <div className="space-y-1.5">
                  {data.recent.map((visit, index) => (
                    <div key={`${visit.at}-${index}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] odd:bg-ink-50/60">
                      <Activity size={12} className="shrink-0 text-ink-400" />
                      <span className="min-w-0 flex-1 truncate font-semibold text-ink-700">{visit.label || visit.path}</span>
                      <span className="hidden text-[10px] text-ink-400 sm:inline">
                        {visit.city ? `${visit.city}, ` : ""}
                        {visit.country}
                      </span>
                      <span className="w-24 text-right text-[10px] text-ink-400">{timeLabel(visit.at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ---------------- Payments ---------------- */

export function PaymentsDashboard() {
  const [range, setRange] = useState<DateRangeValue>(DEFAULT_RANGE_30);
  const { data, loading, error } = useApi<ReportsPayload>(`/api/admin/reports?${rangeQuery(range)}`);
  const collected = data?.payments.methods.reduce((sum, method) => sum + method.total, 0) ?? 0;
  const statusOf = (key: string) => data?.payments.statuses.find((entry) => entry.key === key);
  const methodTotal = Math.max(1, collected);

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Business"
        title="Payments"
        description="Collected amount, payment mix and the latest transactions for the selected period."
      />
      <DateRangeControls value={range} onChange={setRange} />
      {error && <ErrorLine>{error}</ErrorLine>}

      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={Banknote} label="Collected" value={formatBDT(collected)} caption="Paid + cash on delivery orders" accent="from-emerald-400 to-green-700" />
            <Stat icon={ShieldCheck} label="Paid" value={String(statusOf("paid")?.count ?? 0)} caption={formatBDT(statusOf("paid")?.total ?? 0)} accent="from-sky-400 to-blue-700" />
            <Stat icon={Activity} label="Verifying" value={String(statusOf("verifying")?.count ?? 0)} caption={formatBDT(statusOf("verifying")?.total ?? 0)} accent="from-amber-400 to-orange-600" />
            <Stat icon={CreditCard} label="Unpaid / refunded" value={`${statusOf("unpaid")?.count ?? 0} / ${statusOf("refunded")?.count ?? 0}`} caption={formatBDT((statusOf("unpaid")?.total ?? 0) + (statusOf("refunded")?.total ?? 0))} accent="from-rose-400 to-red-700" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Payment methods" description="Amount and order count per method.">
              {data.payments.methods.length === 0 ? (
                <Empty>No payments in this period.</Empty>
              ) : (
                <div className="space-y-3">
                  {data.payments.methods.map((method) => {
                    const share = Math.round((method.total / methodTotal) * 100);
                    return (
                      <div key={method.key}>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-bold text-ink-800">{method.label}</span>
                          <span className="text-ink-500">
                            {method.count} orders · {formatBDT(method.total)} · {share}%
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

            <AdminCard title="Payment status" description="How payments in this period stand.">
              {data.payments.statuses.length === 0 ? (
                <Empty>No payment records yet.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.payments.statuses.map((entry) => (
                    <div key={entry.key} className="flex items-center gap-2 rounded-xl border border-ink-100 bg-ink-50/40 px-3 py-2">
                      <span className="flex-1 text-[12px] font-semibold capitalize text-ink-800">{entry.key}</span>
                      <span className="text-[11px] text-ink-500">{formatBDT(entry.total)}</span>
                      <span className="w-10 text-right text-[12px] font-bold text-ink-900">{entry.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>

          <AdminCard title="Latest transactions" description="Ten most recent orders in this period.">
            {data.payments.recent.length === 0 ? (
              <Empty>No transactions in this period.</Empty>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                  <thead>
                    <tr className="border-b border-ink-100 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                      <th className="py-2 pr-3">Order</th>
                      <th className="py-2 pr-3">Method</th>
                      <th className="py-2 pr-3">Transaction ID</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3 text-right">Amount</th>
                      <th className="py-2 text-right">Placed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.recent.map((row) => (
                      <tr key={row.orderNumber} className="border-b border-ink-50 text-[11.5px]">
                        <td className="py-2 pr-3">
                          <Link href={`/admin/orders?q=${encodeURIComponent(row.orderNumber)}`} className="font-mono font-bold text-brand-700 hover:underline">
                            {row.orderNumber}
                          </Link>
                        </td>
                        <td className="py-2 pr-3 font-semibold text-ink-700">{row.label}</td>
                        <td className="py-2 pr-3 font-mono text-[10.5px] text-ink-500">{row.trxId || "—"}</td>
                        <td className="py-2 pr-3 capitalize text-ink-600">{row.status}</td>
                        <td className="py-2 pr-3 text-right font-bold text-ink-900">{formatBDT(row.total)}</td>
                        <td className="py-2 text-right text-[10.5px] text-ink-400">{timeLabel(row.at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminCard>
        </>
      ) : null}
    </div>
  );
}

/* ---------------- Points ---------------- */

type PointsResponse = {
  settings: PointSettings;
  balances: { totalPoints: number; holders: number; top: { name: string; phone: string; points: number }[] };
};

export function PointsDashboard() {
  const [range, setRange] = useState<DateRangeValue>(DEFAULT_RANGE_30);
  const reports = useApi<ReportsPayload>(`/api/admin/reports?${rangeQuery(range)}`);
  const points = useApi<PointsResponse>("/api/admin/points");
  const [draft, setDraft] = useState<PointSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- adopt the saved settings once loaded
    if (points.data?.settings) setDraft(points.data.settings);
  }, [points.data?.settings]);

  const settings = draft ?? points.data?.settings ?? DEFAULT_POINT_SETTINGS;
  const dirty = Boolean(points.data && draft && JSON.stringify(draft) !== JSON.stringify(points.data.settings));
  const peak = Math.max(1, ...(reports.data?.points.series.map((point) => point.points) ?? [1]));

  const patch = (partial: Partial<PointSettings>) => {
    setDraft((current) => ({ ...(current ?? settings), ...partial }));
    setSaved(false);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setSaveError("");
    try {
      const body = await apiFetch<{ settings: PointSettings }>("/api/admin/points", {
        method: "POST",
        body: JSON.stringify(draft),
      });
      setDraft(body.settings);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Could not save point settings.");
    } finally {
      setSaving(false);
    }
  };

  const data = reports.data;

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Business"
        title="Reward points"
        description="Customers earn the points set on each product. You decide what one point is worth in Taka, and track every point issued per period."
      />
      <DateRangeControls value={range} onChange={setRange} />
      {(reports.error || points.error) && <ErrorLine>{reports.error || points.error}</ErrorLine>}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <AdminCard
          title="Point value"
          description="Admin-selected conversion for the whole store. Nothing changes until you save."
          action={
            <div className="flex items-center gap-2">
              {saved && <span className="text-[11px] font-bold text-emerald-600">Saved</span>}
              <button
                type="button"
                onClick={save}
                disabled={!dirty || saving}
                className="rounded-lg bg-brand-700 px-3.5 py-2 text-[11.5px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save settings"}
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5">
              <span>
                <span className="block text-[12px] font-bold text-ink-800">Points enabled</span>
                <span className="block text-[10.5px] text-ink-400">When off, new orders earn no points.</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.enabled}
                aria-label="Enable reward points"
                onClick={() => patch({ enabled: !settings.enabled })}
                className={cn("relative h-6 w-11 rounded-full transition", settings.enabled ? "bg-emerald-500" : "bg-ink-200")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", settings.enabled ? "left-[22px]" : "left-0.5")} />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput
                label="1 point = ৳ (Taka)"
                value={String(settings.pointValueTk)}
                onChange={(value) => {
                  const parsed = Number(value.replace(/[^\d.]/g, ""));
                  patch({ pointValueTk: Number.isFinite(parsed) ? parsed : settings.pointValueTk });
                }}
                hint="Value shown to customers when redeeming."
              />
              <AdminInput
                label="Taka per point (auto)"
                value={String(settings.takaPerPoint)}
                onChange={(value) => {
                  const parsed = Number(value.replace(/[^\d]/g, ""));
                  patch({ takaPerPoint: parsed || settings.takaPerPoint });
                }}
                hint="Used only when a product has no explicit points."
              />
              <AdminInput
                label="Minimum points to redeem"
                value={String(settings.minRedeem)}
                onChange={(value) => {
                  const parsed = Number(value.replace(/[^\d]/g, ""));
                  patch({ minRedeem: Number.isFinite(parsed) ? parsed : settings.minRedeem });
                }}
                hint="Customers below this balance cannot redeem."
              />
              <div className="rounded-xl border border-brand-100 bg-brand-50/60 px-3 py-2.5 text-[11px] leading-relaxed text-brand-800">
                <Gift size={13} className="mb-1" />
                1 point = <strong>৳{settings.pointValueTk}</strong> store credit. Product points are set per product in the
                product form.
              </div>
            </div>
            {saveError && <ErrorLine>{saveError}</ErrorLine>}
            <Link href="/admin/products" className="inline-block text-[11px] font-bold text-brand-700 hover:underline">
              Set points per product →
            </Link>
          </div>
        </AdminCard>

        <AdminCard title="Outstanding balances" description="Points held by customers right now.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat icon={Gift} label="Balance held" value={(points.data?.balances.totalPoints ?? 0).toLocaleString("en-US")} caption="Across all customers" accent="from-violet-500 to-fuchsia-600" />
            <Stat icon={Users} label="Customers" value={String(points.data?.balances.holders ?? 0)} caption="With a point balance" accent="from-sky-400 to-blue-700" />
          </div>
          <div className="mt-3 space-y-1.5">
            {(points.data?.balances.top ?? []).map((holder, index) => (
              <div key={`${holder.phone}-${index}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] odd:bg-ink-50/60">
                <span className="w-4 text-[10px] font-bold text-ink-400">{index + 1}</span>
                <span className="flex-1 truncate font-semibold text-ink-800">{holder.name}</span>
                <span className="text-[10px] text-ink-400">{holder.phone}</span>
                <span className="font-bold text-ink-900">{holder.points.toLocaleString("en-US")} pts</span>
              </div>
            ))}
            {points.data && points.data.balances.top.length === 0 && <Empty>No customer has earned points yet.</Empty>}
          </div>
        </AdminCard>
      </div>

      {reports.loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat icon={Gift} label="Points issued" value={data.points.issued.toLocaleString("en-US")} caption="In the selected period" accent="from-brand-500 to-brand-800" />
            <Stat icon={ShoppingBag} label="Orders earning points" value={String(data.points.orders)} caption="Cancelled orders excluded" accent="from-emerald-400 to-green-700" />
            <Stat icon={Banknote} label="Point worth" value={formatBDT(Math.round(data.points.issued * settings.pointValueTk))} caption="At the current point value" accent="from-amber-400 to-orange-600" />
          </div>

          <AdminCard title="Points issued" description="Points credited per period from orders.">
            <div className="flex h-40 items-end gap-2">
              {data.points.series.map((point) => (
                <div key={point.key} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9px] font-bold text-ink-500">{point.points}</span>
                  <div
                    className="w-full min-h-[3px] rounded-t-lg bg-gradient-to-t from-violet-700 to-violet-400"
                    style={{ height: `${(point.points / peak) * 100}%` }}
                  />
                  <span className="text-[9px] text-ink-400">{point.label}</span>
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard title="Top point-earning orders" description="Biggest point awards in this period.">
            {data.points.top.length === 0 ? (
              <Empty>No points issued in this period.</Empty>
            ) : (
              <div className="space-y-1.5">
                {data.points.top.map((order) => (
                  <div key={order.orderNumber} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] odd:bg-ink-50/60">
                    <Link href={`/admin/orders?q=${encodeURIComponent(order.orderNumber)}`} className="font-mono font-bold text-brand-700 hover:underline">
                      {order.orderNumber}
                    </Link>
                    <span className="flex-1 truncate text-ink-600">{order.customer}</span>
                    <span className="text-[10px] text-ink-400">{timeLabel(order.at)}</span>
                    <span className="font-bold text-ink-900">{order.points} pts</span>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </>
      ) : null}
    </div>
  );
}

/* ---------------- Security ---------------- */

type SecurityResponse = SecurityOverview & {
  range: { from: string; to: string; granularity: ReportGranularity };
  blocked: BlockedIp[];
};

const EVENT_META: Record<SecurityEventType, { label: string; className: string }> = {
  "login-failed": { label: "Failed sign-in", className: "bg-red-50 text-red-700 ring-red-200" },
  "login-success": { label: "Signed in", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  "login-blocked": { label: "Blocked account", className: "bg-amber-50 text-amber-700 ring-amber-200" },
  registered: { label: "New account", className: "bg-sky-50 text-sky-700 ring-sky-200" },
  "password-reset": { label: "Password reset", className: "bg-violet-50 text-violet-700 ring-violet-200" },
  throttled: { label: "Rate limited", className: "bg-amber-50 text-amber-700 ring-amber-200" },
  blocked: { label: "Blocked IP", className: "bg-rose-50 text-rose-700 ring-rose-200" },
};

export function SecurityDashboard() {
  const [range, setRange] = useState<DateRangeValue>(DEFAULT_RANGE_7);
  const [tick, setTick] = useState(0);
  const { data, loading, error } = useApi<SecurityResponse>(`/api/admin/security?${rangeQuery(range)}&t=${tick}`);
  const [busyIp, setBusyIp] = useState("");
  const [notice, setNotice] = useState("");
  const [manualIp, setManualIp] = useState("");

  const peak = Math.max(1, ...(data?.series.map((point) => point.failures) ?? [1]));
  const locationTotal = data?.topLocations.reduce((sum, entry) => sum + entry.events, 0) ?? 0;

  const act = async (action: "block" | "unblock", ip: string) => {
    const target = ip.trim();
    if (!target) return;
    setBusyIp(target);
    setNotice("");
    try {
      await apiFetch("/api/admin/security", { method: "POST", body: JSON.stringify({ action, ip: target }) });
      setNotice(action === "block" ? `${target} is blocked. Future requests from this address are rejected.` : `${target} has been unblocked.`);
      if (action === "block") setManualIp("");
      setTick((value) => value + 1);
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Could not update the block list.");
    } finally {
      setBusyIp("");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Main"
        title="Security"
        description="Sign-in attempts, throttled requests and blocked networks with their location — protection runs on the server, so attempts from any device are recorded."
      />
      <DateRangeControls value={range} onChange={setRange} />
      {error && <ErrorLine>{error}</ErrorLine>}
      {notice && (
        <p className="rounded-xl bg-sky-50 px-3 py-2 text-[12px] font-semibold text-sky-700 ring-1 ring-sky-200">
          {notice}
        </p>
      )}

      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={Activity} label="Security events" value={data.totals.events.toLocaleString("en-US")} caption="In this period" accent="from-slate-500 to-slate-700" />
            <Stat icon={ShieldAlert} label="Failed sign-ins" value={data.totals.failedLogins.toLocaleString("en-US")} caption="Wrong email or password" accent="from-red-400 to-rose-700" />
            <Stat icon={Ban} label="Blocked attempts" value={data.totals.blockedAttempts.toLocaleString("en-US")} caption="Throttled, blocked or suspended" accent="from-amber-400 to-orange-600" />
            <Stat icon={Globe} label="Unique addresses" value={data.totals.uniqueIps.toLocaleString("en-US")} caption="Distinct IPs seen" accent="from-sky-400 to-blue-700" />
          </div>

          <AdminCard title="Failed attempts" description="Sign-in failures, throttled and blocked requests per period.">
            <div className="flex h-44 items-end gap-2">
              {data.series.map((point) => (
                <div key={point.key} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9px] font-bold text-ink-500">{point.failures}</span>
                  <div
                    className="w-full min-h-[3px] rounded-t-lg bg-gradient-to-t from-rose-600 to-rose-400"
                    style={{ height: `${(point.failures / peak) * 100}%` }}
                  />
                  <span className="text-[9px] text-ink-400">{point.label}</span>
                </div>
              ))}
            </div>
          </AdminCard>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Where attempts come from" description="Country and city resolved from the network address.">
              {data.topLocations.length === 0 ? (
                <Empty>No attempts recorded in this period.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.topLocations.map((entry, index) => (
                    <div key={`${entry.country}-${entry.city}-${index}`} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                      <MapPin size={13} className="text-ink-400" />
                      <span className="flex-1 truncate text-[12px] font-semibold text-ink-800">
                        {entry.city ? `${entry.city}, ` : ""}
                        {entry.country}
                      </span>
                      <span className="text-[11px] text-ink-500">{entry.events} events</span>
                      <span className={cn("w-16 text-right text-[10.5px] font-bold", entry.failures ? "text-rose-600" : "text-ink-400")}>
                        {entry.failures} failed
                      </span>
                    </div>
                  ))}
                  <p className="text-[10.5px] text-ink-400">{locationTotal.toLocaleString("en-US")} events in this period.</p>
                </div>
              )}
            </AdminCard>

            <AdminCard title="Addresses to watch" description="Most failures first — block a network with one click.">
              {data.topIps.length === 0 ? (
                <Empty>IP activity will appear here.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.topIps.map((entry) => {
                    const blocked = data.blocked.some((row) => row.ip === entry.ip);
                    return (
                      <div key={entry.ip} className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-100 px-3 py-2">
                        <span className="font-mono text-[11.5px] font-bold text-ink-800">{entry.ip}</span>
                        <span className="text-[10.5px] text-ink-400">
                          {entry.city ? `${entry.city}, ` : ""}
                          {entry.country}
                        </span>
                        <span className="ml-auto text-[10.5px] text-ink-500">{entry.events} events</span>
                        <span className={cn("text-[10.5px] font-bold", entry.failures ? "text-rose-600" : "text-ink-400")}>
                          {entry.failures} failed
                        </span>
                        <button
                          type="button"
                          disabled={blocked || busyIp === entry.ip || entry.ip === "unknown"}
                          onClick={() => void act("block", entry.ip)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10.5px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Ban size={11} />
                          {blocked ? "Blocked" : busyIp === entry.ip ? "Blocking…" : "Block"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </AdminCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminCard title="Recent security events" description="Newest first; the newest 40 attempts in this period.">
              {data.recent.length === 0 ? (
                <Empty>No events recorded in this period.</Empty>
              ) : (
                <div className="space-y-1.5">
                  {data.recent.map((event, index) => {
                    const meta = EVENT_META[event.type] ?? { label: event.type, className: "bg-ink-50 text-ink-600 ring-ink-200" };
                    return (
                      <div key={`${event.at}-${index}`} className="flex flex-wrap items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] odd:bg-ink-50/60">
                        <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ring-1", meta.className)}>
                          {meta.label}
                        </span>
                        <span className="font-mono text-[10.5px] text-ink-600">{event.ip}</span>
                        {event.email && <span className="max-w-[140px] truncate text-[10.5px] text-ink-500">{event.email}</span>}
                        <span className="min-w-0 flex-1 truncate text-[10px] text-ink-400">
                          {event.city ? `${event.city}, ` : ""}
                          {event.country}
                          {event.path ? ` · ${event.path}` : ""}
                        </span>
                        <span className="w-[92px] text-right text-[10px] text-ink-400">{timeLabel(event.at)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </AdminCard>

            <AdminCard title="Blocked networks" description="Requests from these addresses are rejected before reaching sign-in.">
              <div className="mb-3 flex flex-wrap items-end gap-2">
                <AdminInput label="Block an IP address" value={manualIp} onChange={setManualIp} placeholder="203.0.113.10" className="min-w-[180px] flex-1" />
                <button
                  type="button"
                  disabled={!manualIp.trim() || busyIp === manualIp.trim()}
                  onClick={() => void act("block", manualIp)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-[11.5px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Lock size={12} /> Block
                </button>
              </div>
              {data.blocked.length === 0 ? (
                <Empty>No networks are blocked right now.</Empty>
              ) : (
                <div className="space-y-2">
                  {data.blocked.map((entry) => (
                    <div key={entry.ip} className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-100 bg-rose-50/50 px-3 py-2">
                      <Lock size={12} className="text-rose-500" />
                      <span className="font-mono text-[11.5px] font-bold text-ink-800">{entry.ip}</span>
                      <span className="min-w-0 flex-1 truncate text-[10.5px] text-ink-500">
                        {entry.reason || "Blocked by admin"} · {timeLabel(entry.at)}
                      </span>
                      <button
                        type="button"
                        disabled={busyIp === entry.ip}
                        onClick={() => void act("unblock", entry.ip)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[10.5px] font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
                      >
                        <Unlock size={11} />
                        {busyIp === entry.ip ? "Working…" : "Unblock"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-ink-400">
                <ShieldCheck size={12} className="text-emerald-500" />
                Sign-in is limited to 8 attempts per 10 minutes and every attempt is logged with its location.
              </p>
            </AdminCard>
          </div>
        </>
      ) : null}
    </div>
  );
}
