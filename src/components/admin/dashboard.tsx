"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  Banknote,
  ChevronRight,
  Eye,
  FileText,
  HelpCircle,
  Layers,
  LayoutTemplate,
  ListFilter,
  MessageSquare,
  Package,
  PlusCircle,
  Settings2,
  Shapes,
  ShoppingBag,
  Star,
} from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import { useContent } from "@/components/content-provider";
import { useStore } from "@/components/store-provider";
import { summariseAnalytics } from "@/lib/analytics";
import { childCategories, type StockStatus, STOCK_STATUS_LABELS } from "@/lib/catalog";
import { brands, formatBDT } from "@/lib/data";
import { formatContentDate } from "@/lib/content";
import { AdminCard } from "./ui";
import { useAnalyticsEvents } from "./use-analytics-events";
import { cn } from "@/lib/utils";

const orderStatusTone: Record<string, string> = {
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  confirmed: "bg-sky-50 text-sky-700 ring-sky-200",
  processing: "bg-amber-50 text-amber-700 ring-amber-200",
  pending: "bg-ink-100 text-ink-600 ring-ink-200",
  cancelled: "bg-red-50 text-red-600 ring-red-200",
};

function StatCard({
  label,
  value,
  caption,
  icon: Icon,
  accent,
  href,
  hrefLabel,
}: {
  label: string;
  value: string;
  caption: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  accent: string;
  href: string;
  hrefLabel: string;
}) {
  return (
    <Link
      href={href}
      aria-label={`${label} — ${hrefLabel}`}
      className="group flex flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-[0_1px_2px_rgba(11,18,36,0.04),0_14px_30px_-24px_rgba(11,18,36,0.3)] transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[0_16px_34px_-22px_rgba(234,88,12,0.55)]"
    >
      <div className="flex items-start justify-between">
        <span className={cn("grid h-10 w-10 place-items-center rounded-xl text-white shadow-sm", accent)}>
          <Icon size={17} />
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 px-2 py-1 text-[10px] font-bold text-ink-400 transition group-hover:bg-brand-50 group-hover:text-brand-700">
          Details
          <ArrowRight size={11} className="transition group-hover:translate-x-0.5" />
        </span>
      </div>
      <p className="mt-3 font-display text-[23px] font-extrabold leading-none tracking-tight text-ink-900">{value}</p>
      <p className="mt-1.5 text-[12px] font-bold text-ink-800">{label}</p>
      <p className="mt-0.5 text-[10.5px] text-ink-400">{caption}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 transition group-hover:gap-1.5 group-hover:text-brand-700">
        {hrefLabel}
        <ArrowRight size={12} />
      </span>
    </Link>
  );
}

const quickActions = [
  { href: "/admin/products/new", label: "Add product", sub: "Create a new catalog item", icon: PlusCircle },
  { href: "/admin/products", label: "Manage products", sub: "Edit, duplicate or delete", icon: Package },
  { href: "/admin/categories", label: "Manage categories", sub: "Main, sub and child levels", icon: Shapes },
  { href: "/admin/content/homepage", label: "Homepage content", sub: "Banners, rows and sections", icon: LayoutTemplate },
  { href: "/admin/content/pages", label: "Pages & blog", sub: "Custom pages and posts", icon: FileText },
  { href: "/admin/content/offers", label: "Offers", sub: "Coupons and campaigns", icon: BadgePercent },
  { href: "/admin/settings", label: "Store settings", sub: "Logo, banner, delivery, EMI", icon: Settings2 },
];

export function AdminDashboard() {
  const { products, categories, attributes, mounted: catalogReady } = useCatalog();
  const { orders, mounted: storeReady } = useStore();
  const { comments, reviews, questions, mounted: contentReady } = useContent();
  const events = useAnalyticsEvents();
  const mounted = catalogReady && storeReady && contentReady;

  const summary = useMemo(() => summariseAnalytics(events), [events]);

  const stats = useMemo(() => {
    const active = products.filter((product) => product.active).length;
    const revenue = orders.reduce((sum, order) => sum + order.total, 0);
    const itemsSold = orders.reduce((sum, order) => sum + order.items.reduce((count, item) => count + item.qty, 0), 0);
    const mains = childCategories(categories, null);
    const values = attributes.reduce((sum, attribute) => sum + attribute.values.length, 0);
    const pendingReviews = reviews.filter((review) => review.status === "pending").length;
    const pendingComments = comments.filter((comment) => comment.status === "pending").length;
    const openQuestions = questions.filter((question) => !question.answered).length;
    const stockCounts = (Object.keys(STOCK_STATUS_LABELS) as StockStatus[]).map((status) => ({
      status,
      count: products.filter((product) => product.stockStatus === status).length,
    }));
    return { active, revenue, itemsSold, mains, values, pendingReviews, pendingComments, openQuestions, stockCounts };
  }, [products, categories, attributes, orders, reviews, comments, questions]);

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);
  const recentComments = useMemo(
    () => [...comments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4),
    [comments]
  );

  if (!mounted) {
    return (
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-[168px] animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
        <div className="space-y-5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-48 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          href="/admin/products"
          hrefLabel="View products"
          label="Products"
          value={String(products.length)}
          caption={`${stats.active} active · ${products.length - stats.active} hidden`}
          icon={Package}
          accent="bg-gradient-to-br from-brand-500 to-brand-700"
        />
        <StatCard
          href="/admin/analytics"
          hrefLabel="View analytics"
          label="Revenue"
          value={formatBDT(stats.revenue)}
          caption={`${stats.itemsSold} items sold`}
          icon={Banknote}
          accent="bg-gradient-to-br from-emerald-400 to-green-700"
        />
        <StatCard
          href="/admin/analytics"
          hrefLabel="View analytics"
          label="Orders"
          value={String(orders.length)}
          caption={orders.length ? `Avg. ${formatBDT(Math.round(stats.revenue / orders.length))} per order` : "No orders yet"}
          icon={ShoppingBag}
          accent="bg-gradient-to-br from-amber-400 to-orange-600"
        />
        <StatCard
          href="/admin/visitors"
          hrefLabel="View visitors"
          label="Page views"
          value={String(summary.pageViews)}
          caption={`${summary.productViews} product views`}
          icon={Eye}
          accent="bg-gradient-to-br from-sky-400 to-blue-700"
        />
        <StatCard
          href="/admin/categories"
          hrefLabel="View categories"
          label="Categories"
          value={String(categories.length)}
          caption={`${stats.mains.length} main · ${categories.length - stats.mains.length} sub & child`}
          icon={Layers}
          accent="bg-gradient-to-br from-violet-500 to-fuchsia-600"
        />
        <StatCard
          href="/admin/content/reviews"
          hrefLabel="Review moderation"
          label="Pending reviews"
          value={String(stats.pendingReviews)}
          caption={`${stats.pendingComments} comments · ${stats.openQuestions} questions waiting`}
          icon={Star}
          accent="bg-gradient-to-br from-rose-400 to-red-700"
        />
      </div>

      <AdminCard
        title="Recent orders"
        description="Newest orders placed on this device — open analytics for the full order list."
        action={
          <Link href="/admin/analytics" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline">
            View all orders
            <ArrowRight size={12} />
          </Link>
        }
      >
        {recentOrders.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-8 text-center text-[12px] text-ink-500">
            No orders yet — place a test order from the storefront checkout.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-ink-100 text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">
                  <th className="pb-2 pr-3">Order</th>
                  <th className="pb-2 pr-3">Customer</th>
                  <th className="pb-2 pr-3">Status</th>
                  <th className="pb-2 pr-3">Date</th>
                  <th className="pb-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-ink-50 last:border-0">
                    <td className="py-2.5 pr-3 text-[12px] font-bold text-ink-900">{order.id}</td>
                    <td className="py-2.5 pr-3 text-[12px] text-ink-600">
                      {order.customer.name || "Guest"}
                      <span className="block text-[10px] text-ink-400">{order.payment}</span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={cn(
                          "inline-block rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ring-1",
                          orderStatusTone[order.status] ?? orderStatusTone.pending
                        )}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-[11px] text-ink-500">{formatContentDate(order.date)}</td>
                    <td className="py-2.5 text-right text-[12px] font-bold text-ink-900">{formatBDT(order.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      <AdminCard title="Quick actions" description="Jump straight into any admin section.">
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {quickActions.map(({ href, label, sub, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2.5 transition hover:border-brand-300 hover:bg-brand-50/40"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-900 text-white transition group-hover:bg-brand-600">
                <Icon size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-bold text-ink-900">{label}</span>
                <span className="block text-[10.5px] text-ink-400">{sub}</span>
              </span>
              <ChevronRight size={15} className="text-ink-300 transition group-hover:text-brand-600" />
            </Link>
          ))}
        </div>
      </AdminCard>

      <AdminCard
        title="Latest comments"
        description="Newest customer comments across the site."
        action={
          <Link href="/admin/content/comments" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline">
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
                className="group flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2 transition hover:border-brand-300 hover:bg-brand-50/40"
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
                      : comment.status === "spam"
                        ? "bg-red-50 text-red-600 ring-red-200"
                        : "bg-amber-50 text-amber-700 ring-amber-200"
                  )}
                >
                  {comment.status}
                </span>
                <ChevronRight size={15} className="text-ink-300 transition group-hover:text-brand-600" />
              </Link>
            ))}
          </div>
        )}
      </AdminCard>

      <AdminCard title="Store summary" description="System status at a glance — open any row for details.">
        <div className="grid gap-2 xl:grid-cols-2">
          {[
            {
              label: "Product catalog",
              value: stats.active ? "Active" : "Empty",
              detail: `${products.length} products · ${stats.values} attribute values`,
              icon: Package,
              href: "/admin/products",
              ok: stats.active > 0,
            },
            {
              label: "Stock status",
              value: `${stats.stockCounts.find((entry) => entry.status === "out-of-stock")?.count ?? 0} out of stock`,
              detail: "Needs restocking soon",
              icon: ListFilter,
              href: "/admin/products",
              ok: (stats.stockCounts.find((entry) => entry.status === "out-of-stock")?.count ?? 0) === 0,
            },
            {
              label: "Moderation queue",
              value: stats.pendingReviews + stats.pendingComments ? "Needs attention" : "Clear",
              detail: `${stats.pendingReviews} reviews · ${stats.pendingComments} comments pending`,
              icon: MessageSquare,
              href: "/admin/content/reviews",
              ok: stats.pendingReviews + stats.pendingComments === 0,
            },
            {
              label: "Customer questions",
              value: stats.openQuestions ? `${stats.openQuestions} unanswered` : "Clear",
              detail: "Product page Q&A",
              icon: HelpCircle,
              href: "/admin/content/questions",
              ok: stats.openQuestions === 0,
            },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="group flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2.5 transition hover:border-brand-300 hover:bg-brand-50/40"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-900 text-white transition group-hover:bg-brand-600">
                <item.icon size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-ink-900">{item.label}</p>
                <p className="text-[10.5px] text-ink-400">{item.detail}</p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1",
                  item.ok
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-amber-50 text-amber-700 ring-amber-200"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", item.ok ? "bg-emerald-500" : "bg-amber-500")} />
                {item.value}
              </span>
              <ChevronRight size={15} className="text-ink-300 transition group-hover:text-brand-600" />
            </Link>
          ))}
        </div>
      </AdminCard>

      <AdminCard
        title="Traffic"
        description="Page views recorded on this store, last 7 days."
        action={
          <Link href="/admin/visitors" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline">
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
          <Link href="/admin/products" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline">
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
                className="group flex items-center gap-2.5 rounded-xl border border-ink-100 px-3 py-2 transition hover:border-brand-300 hover:bg-brand-50/40"
              >
                <span className="w-4 text-[10px] font-bold text-ink-400">{index + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URLs */}
                <img src={product.images[0]} alt="" className="h-8 w-8 rounded-lg border border-ink-100 object-contain p-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-bold text-ink-900">{product.name}</p>
                  <p className="text-[10.5px] text-ink-400">
                    {brands.find((brand) => brand.slug === product.brand)?.name || product.brand}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-ink-500">{product.sold} sold</span>
                <ChevronRight size={15} className="text-ink-300 transition group-hover:text-brand-600" />
              </Link>
            ))}
        </div>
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
            className="w-full min-h-[3px] rounded-t-lg bg-gradient-to-t from-brand-700 to-brand-400"
            style={{ height: `${(day.pageViews / peak) * 100}%` }}
          />
          <span className="text-[9px] text-ink-400">{day.label}</span>
        </div>
      ))}
    </div>
  );
}
