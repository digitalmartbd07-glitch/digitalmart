"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  ChevronRight,
  Clock3,
  ExternalLink,
  Package,
  PlusCircle,
  ShoppingBag,
  Star,
  Users,
} from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import { useContent } from "@/components/content-provider";
import { useStore } from "@/components/store-provider";
import { useSiteSettings } from "@/components/site-settings-provider";
import { useAuth } from "@/components/auth-provider";
import { summariseAnalytics } from "@/lib/analytics";
import { formatBDT } from "@/lib/data";
import { formatContentDate } from "@/lib/content";
import { ORDER_STATUS_LABELS, type ClientOrder, type OrderStatus } from "@/lib/order-types";
import { AdminCard } from "./ui";
import { useAnalyticsEvents } from "./use-analytics-events";
import { apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type ServerStats = {
  total: number;
  pending: number;
  shipped: number;
  delivered: number;
  revenue: number;
  today: number;
  customers: number;
};

const orderStatusTone: Record<string, string> = {
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  confirmed: "bg-sky-50 text-sky-700 ring-sky-200",
  processing: "bg-amber-50 text-amber-700 ring-amber-200",
  packed: "bg-violet-50 text-violet-700 ring-violet-200",
  shipped: "bg-blue-50 text-blue-700 ring-blue-200",
  pending: "bg-ink-100 text-ink-600 ring-ink-200",
  cancelled: "bg-red-50 text-red-600 ring-red-200",
  returned: "bg-ink-100 text-ink-600 ring-ink-200",
};

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  href,
  linkLabel,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  tone: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <article className="flex flex-col gap-3.5 rounded-[14px] border border-[#e6eaf0] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05),0_6px_20px_rgba(16,24,40,0.06)] transition hover:-translate-y-[3px] hover:shadow-[0_10px_26px_rgba(16,24,40,0.1)]">
      <span className={cn("grid h-11 w-11 place-items-center rounded-xl", tone)}>
        <Icon size={18} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[12.5px] font-semibold text-[#64748b]">{label}</span>
        <strong className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#0b1a2a]">{value}</strong>
      </span>
      <Link href={href} className="text-[12.5px] font-bold text-[#ef4a23] hover:underline">
        {linkLabel} →
      </Link>
    </article>
  );
}

function Panel({
  kicker,
  title,
  href,
  linkLabel,
  children,
  className,
}: {
  kicker: string;
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-[14px] border border-[#e6eaf0] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05),0_6px_20px_rgba(16,24,40,0.06)]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3.5 border-b border-[#e6eaf0] px-5 py-[18px]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ef4a23]">{kicker}</p>
          <h3 className="mt-0.5 text-[15.5px] font-bold text-[#0b1a2a]">{title}</h3>
        </div>
        {href && (
          <Link href={href} className="text-[12.5px] font-bold text-[#ef4a23] hover:underline">
            {linkLabel ?? "View all"}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

const quickActions = [
  { href: "/admin/products/new", label: "Add product", sub: "Add a new hardware product", icon: PlusCircle },
  { href: "/admin/products", label: "Manage products", sub: "Edit product catalogue", icon: Package },
  { href: "/admin/orders", label: "Orders", sub: "Process and update orders", icon: ShoppingBag },
  { href: "/", label: "View website", sub: "Open the customer website", icon: ExternalLink, external: true },
];

export function AdminDashboard() {
  const { products, categories, mounted: catalogReady } = useCatalog();
  const { orders, mounted: storeReady } = useStore();
  const { comments, reviews, questions, mounted: contentReady } = useContent();
  const { settings } = useSiteSettings();
  const { user } = useAuth();
  const events = useAnalyticsEvents();
  const mounted = catalogReady && storeReady && contentReady;
  const [server, setServer] = useState<{ stats: ServerStats; recentOrders: ClientOrder[] } | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch<{ stats: ServerStats; recentOrders: ClientOrder[] }>("/api/admin/stats")
      .then((body) => {
        if (alive) setServer(body);
      })
      .catch(() => {
        /* dashboard falls back to on-device analytics */
      });
    return () => {
      alive = false;
    };
  }, []);

  const summary = useMemo(() => summariseAnalytics(events), [events]);

  const stats = useMemo(() => {
    const active = products.filter((product) => product.active).length;
    const revenue = server?.stats.revenue ?? orders.reduce((sum, order) => sum + order.total, 0);
    const orderCount = server?.stats.total ?? orders.length;
    const pendingReviews = reviews.filter((review) => review.status === "pending").length;
    const pendingComments = comments.filter((comment) => comment.status === "pending").length;
    const openQuestions = questions.filter((question) => !question.answered).length;
    const outOfStock = products.filter((product) => product.stockStatus === "out-of-stock").length;
    return {
      active,
      revenue,
      orderCount,
      pendingOrders: server?.stats.pending ?? 0,
      customers: server?.stats.customers ?? 0,
      pendingReviews,
      pendingComments,
      openQuestions,
      outOfStock,
      mains: categories.filter((category) => !category.parentId).length,
    };
  }, [products, categories, orders, reviews, comments, questions, server]);

  const storeName = settings.identity.storeName || "DigitalMart";
  const welcomeName = user?.name || "Admin";

  const recentOrders = useMemo(
    () =>
      server
        ? server.recentOrders.map((order) => ({
            id: order.orderNumber,
            name: order.customer.name || "Guest",
            payment: order.payment.label,
            status: order.status as OrderStatus,
            date: order.createdAt,
            total: order.total,
          }))
        : orders.slice(0, 6).map((order) => ({
            id: order.id,
            name: order.customer.name || "Guest",
            payment: order.payment,
            status: order.status as OrderStatus,
            date: order.date,
            total: order.total,
          })),
    [server, orders]
  );
  const recentComments = useMemo(
    () => [...comments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4),
    [comments]
  );

  if (!mounted) {
    return (
      <div className="space-y-[18px]">
        <div className="h-[148px] animate-pulse rounded-2xl bg-ink-100" />
        <div className="grid gap-[18px] [grid-template-columns:repeat(auto-fit,minmax(210px,1fr))]">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-[172px] animate-pulse rounded-[14px] bg-ink-100" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-[14px] bg-ink-100" />
      </div>
    );
  }

  return (
    <div className="space-y-[22px]">
      <section className="flex flex-wrap items-center justify-between gap-[18px] rounded-2xl bg-[radial-gradient(120%_160%_at_100%_0%,rgba(239,74,35,0.16),transparent_55%),linear-gradient(120deg,#0b1a2a_0%,#16304c_100%)] px-6 py-6 text-[#e2e8f0] shadow-[0_1px_2px_rgba(16,24,40,0.05),0_6px_20px_rgba(16,24,40,0.06)] sm:px-7">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff8a5c]">Overview</p>
          <h2 className="mt-1 text-[22px] font-bold text-white">Welcome back, {welcomeName}</h2>
          <p className="mt-1.5 text-[13.5px] text-[#a9b8c9]">
            Manage your {storeName} business from one place.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-[10px] bg-gradient-to-br from-[#ef4a23] to-[#ff6a3d] px-5 py-3 text-[13.5px] font-bold text-white shadow-[0_6px_16px_rgba(239,74,35,0.28)] transition hover:-translate-y-px hover:shadow-[0_8px_20px_rgba(239,74,35,0.35)]"
        >
          + Add product
        </Link>
      </section>

      <section className="grid gap-[18px] [grid-template-columns:repeat(auto-fit,minmax(210px,1fr))]">
        <StatCard
          label="Total products"
          value={String(products.length)}
          icon={Package}
          tone="bg-[#e8efff] text-[#2563eb]"
          href="/admin/products"
          linkLabel="View products"
        />
        <StatCard
          label="Total orders"
          value={String(stats.orderCount)}
          icon={ShoppingBag}
          tone="bg-[#e7f7ec] text-[#16a34a]"
          href="/admin/orders"
          linkLabel="View orders"
        />
        <StatCard
          label="Pending orders"
          value={String(stats.pendingOrders)}
          icon={Clock3}
          tone="bg-[#fef3c7] text-[#d97706]"
          href="/admin/orders?status=pending"
          linkLabel="Process orders"
        />
        <StatCard
          label="Customers"
          value={String(stats.customers)}
          icon={Users}
          tone="bg-[#eef2ff] text-[#4f46e5]"
          href="/admin/customers"
          linkLabel="View customers"
        />
        <StatCard
          label="Revenue"
          value={formatBDT(stats.revenue)}
          icon={Banknote}
          tone="bg-[#e7f7ec] text-[#16a34a]"
          href="/admin/analytics"
          linkLabel="View analytics"
        />
        <StatCard
          label="Pending reviews"
          value={String(stats.pendingReviews)}
          icon={Star}
          tone="bg-[#fef3c7] text-[#d97706]"
          href="/admin/content/reviews"
          linkLabel="Review moderation"
        />
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel kicker="Orders" title="Recent orders" href="/admin/orders" linkLabel="View all">
          {recentOrders.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-5 py-11 text-center">
              <span className="grid h-[52px] w-[52px] place-items-center rounded-[14px] bg-[#eef2f6] text-[#94a3b8]">
                <ShoppingBag size={20} />
              </span>
              <h4 className="text-[15px] font-bold text-[#16202e]">No orders yet</h4>
              <p className="text-[13px] text-[#64748b]">New orders from the storefront will appear here.</p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-[13.5px]">
                <thead>
                  <tr>
                    <th className="border-b border-[#e6eaf0] bg-[#f8fafc] px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748b]">Order</th>
                    <th className="border-b border-[#e6eaf0] bg-[#f8fafc] px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748b]">Customer</th>
                    <th className="border-b border-[#e6eaf0] bg-[#f8fafc] px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748b]">Status</th>
                    <th className="border-b border-[#e6eaf0] bg-[#f8fafc] px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748b]">Date</th>
                    <th className="border-b border-[#e6eaf0] bg-[#f8fafc] px-5 py-3 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748b]">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="border-b border-[#eef1f6] transition last:border-0 hover:bg-[#f8fafc]">
                      <td className="px-5 py-3.5 font-semibold text-[#16202e]">{order.id}</td>
                      <td className="px-5 py-3.5 text-[#334155]">
                        {order.name}
                        <span className="block text-[11px] text-[#64748b]">{order.payment}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={cn(
                            "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1",
                            orderStatusTone[order.status] ?? orderStatusTone.pending
                          )}
                        >
                          {ORDER_STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-[12px] text-[#64748b]">{formatContentDate(order.date)}</td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#16202e]">{formatBDT(order.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel kicker="Quick actions" title="Manage store">
          <div className="flex flex-col gap-2 p-3">
            {quickActions.map(({ href, label, sub, icon: Icon, external }) =>
              external ? (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener"
                  className="group flex items-center gap-3.5 rounded-[11px] border border-transparent px-3 py-3 transition hover:border-[#e6eaf0] hover:bg-[#f8fafc]"
                >
                  <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[10px] bg-[linear-gradient(135deg,#0b1a2a,#16304c)] text-white">
                    <Icon size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-[#16202e]">{label}</span>
                    <span className="block text-[11.5px] text-[#64748b]">{sub}</span>
                  </span>
                  <b className="font-bold text-[#cbd5e1] transition group-hover:translate-x-[3px] group-hover:text-[#ef4a23]">→</b>
                </a>
              ) : (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-center gap-3.5 rounded-[11px] border border-transparent px-3 py-3 transition hover:border-[#e6eaf0] hover:bg-[#f8fafc]"
                >
                  <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[10px] bg-[linear-gradient(135deg,#0b1a2a,#16304c)] text-white">
                    <Icon size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-[#16202e]">{label}</span>
                    <span className="block text-[11.5px] text-[#64748b]">{sub}</span>
                  </span>
                  <b className="font-bold text-[#cbd5e1] transition group-hover:translate-x-[3px] group-hover:text-[#ef4a23]">→</b>
                </Link>
              )
            )}
          </div>
        </Panel>
      </section>

      <Panel kicker="System" title="Store summary">
        <div className="grid gap-3.5 p-5 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
          {[
            { label: "Product catalogue", value: stats.active ? "Active" : "Empty" },
            { label: "Product reviews", value: String(reviews.length) },
            {
              label: "Moderation queue",
              value: stats.pendingReviews + stats.pendingComments > 0 ? "Needs review" : "Clear",
            },
            { label: "Stock alerts", value: stats.outOfStock > 0 ? `${stats.outOfStock} out of stock` : "All in stock" },
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-1 rounded-[11px] border border-dashed border-[#d8dfe8] bg-[#fbfcfe] px-[18px] py-4">
              <span className="text-[12px] font-semibold text-[#64748b]">{item.label}</span>
              <strong className="text-[16px] font-bold text-[#0b1a2a]">{item.value}</strong>
            </div>
          ))}
        </div>
      </Panel>

      <AdminCard
        title="Traffic"
        description="Page views recorded on this store, last 7 days."
        action={
          <Link href="/admin/visitors" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#ef4a23] hover:underline">
            View visitors
            <ArrowRight size={12} />
          </Link>
        }
      >
        <TrafficBars pageViews={summary.daily.map((day) => ({ label: day.label, pageViews: day.pageViews }))} />
      </AdminCard>

      <AdminCard
        title="Top selling products"
        description="Ranked by units sold — open a product to edit it."
        action={
          <Link href="/admin/products" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#ef4a23] hover:underline">
            All products
            <ArrowRight size={12} />
          </Link>
        }
      >
        <div className="grid gap-2 xl:grid-cols-2">
          {[...products]
            .sort((a, b) => b.sold - a.sold)
            .slice(0, 6)
            .map((product, index) => (
              <Link
                key={product.id}
                href={`/admin/products/edit/${product.id}`}
                className="group flex items-center gap-2.5 rounded-xl border border-ink-100 px-3 py-2 transition hover:border-[#fda674] hover:bg-[#fff4ed]/40"
              >
                <span className="w-4 text-[10px] font-bold text-ink-400">{index + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URLs */}
                <img src={product.images[0]} alt="" className="h-8 w-8 rounded-lg border border-ink-100 object-contain p-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-bold text-ink-900">{product.name}</p>
                  <p className="text-[10.5px] text-ink-400">{product.brand}</p>
                </div>
                <span className="text-[11px] font-semibold text-ink-500">{product.sold} sold</span>
                <ChevronRight size={15} className="text-ink-300 transition group-hover:text-[#ef4a23]" />
              </Link>
            ))}
        </div>
      </AdminCard>

      <AdminCard
        title="Latest comments"
        description="Newest customer comments across the site."
        action={
          <Link href="/admin/content/comments" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#ef4a23] hover:underline">
            Moderate comments
            <ArrowRight size={12} />
          </Link>
        }
      >
        {recentComments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
            No comments yet.
          </p>
        ) : (
          <div className="grid gap-2 xl:grid-cols-2">
            {recentComments.map((comment) => (
              <Link
                key={comment.id}
                href="/admin/content/comments"
                className="group flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2 transition hover:border-[#fda674] hover:bg-[#fff4ed]/40"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-900 text-[11px] font-extrabold text-white">
                  {comment.author.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-bold text-ink-900">{comment.author}</p>
                  <p className="truncate text-[11px] text-ink-500">{comment.body}</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ring-1",
                    comment.status === "approved"
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : comment.status === "spam" || comment.status === "rejected"
                        ? "bg-red-50 text-red-600 ring-red-200"
                        : "bg-amber-50 text-amber-700 ring-amber-200"
                  )}
                >
                  {comment.status}
                </span>
                <ChevronRight size={15} className="text-ink-300 transition group-hover:text-[#ef4a23]" />
              </Link>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}

function TrafficBars({ pageViews }: { pageViews: { label: string; pageViews: number }[] }) {
  const peak = Math.max(1, ...pageViews.map((day) => day.pageViews));
  return (
    <div className="flex h-36 items-end gap-2">
      {pageViews.map((day) => (
        <div key={day.label} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-[9.5px] font-bold text-ink-500">{day.pageViews}</span>
          <div
            className="w-full min-h-[3px] rounded-t-lg bg-gradient-to-t from-[#ef4a23] to-[#ff9a6c]"
            style={{ height: `${(day.pageViews / peak) * 100}%` }}
          />
          <span className="text-[9px] text-ink-400">{day.label}</span>
        </div>
      ))}
    </div>
  );
}
