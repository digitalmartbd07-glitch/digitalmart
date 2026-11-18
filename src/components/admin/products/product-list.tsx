"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import {
  STOCK_STATUS_LABELS,
  childCategories,
  type CatalogCategory,
  type CatalogProduct,
  type StockStatus,
} from "@/lib/catalog";
import { brands, formatBDT } from "@/lib/data";
import { AdminCard } from "../ui";
import { cn } from "@/lib/utils";

const statusTone: Record<StockStatus, string> = {
  "in-stock": "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "out-of-stock": "bg-red-50 text-red-600 ring-red-200",
  "coming-soon": "bg-amber-50 text-amber-700 ring-amber-200",
  "pre-order": "bg-sky-50 text-sky-700 ring-sky-200",
  discontinued: "bg-ink-100 text-ink-500 ring-ink-200",
};

const selectClass = "field h-8 min-w-0 flex-1 py-0 text-[11.5px] sm:flex-none sm:w-44";
const bulkSelectClass = "field h-8 w-[124px] shrink-0 py-0 text-[11.5px]";
const bulkInputClass = "field h-8 w-[76px] shrink-0 py-0 text-[11.5px]";
const bulkDividerClass = "h-6 w-px shrink-0 bg-ink-200";
const applyClass =
  "shrink-0 rounded-lg bg-ink-900 px-3 py-1.5 text-[10.5px] font-bold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-35";

function categoryNames(categories: CatalogCategory[], product: CatalogProduct) {
  const main = categories.find((category) => category.slug === product.category);
  const sub = product.subSlug ? categories.find((category) => category.slug === product.subSlug) : undefined;
  const child = product.childSlug ? categories.find((category) => category.slug === product.childSlug) : undefined;
  return {
    main: main?.name || product.category || "—",
    sub: sub?.name || product.subSlug || "",
    child: child?.name || product.childSlug || "",
  };
}

export function ProductList() {
  const { mounted, products, categories, saveProduct, duplicateProduct, deleteProduct } = useCatalog();
  const [query, setQuery] = useState("");
  const [mainFilter, setMainFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | StockStatus>("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const [bulkMain, setBulkMain] = useState("");
  const [bulkSub, setBulkSub] = useState("");
  const [bulkChild, setBulkChild] = useState("");
  const [bulkStock, setBulkStock] = useState<"" | StockStatus>("");
  const [bulkRegular, setBulkRegular] = useState("");
  const [bulkSale, setBulkSale] = useState("");
  const [bulkClearSale, setBulkClearSale] = useState(false);
  const [bulkDiscount, setBulkDiscount] = useState("");
  const [bulkDiscountKind, setBulkDiscountKind] = useState<"percent" | "flat">("percent");
  const [bulkSelectionAction, setBulkSelectionAction] = useState("");

  const brandName = (slug: string) => brands.find((brand) => brand.slug === slug)?.name || slug || "—";
  const mains = childCategories(categories, null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = products.filter((product) => {
      if (mainFilter !== "all" && product.category !== mainFilter) return false;
      if (statusFilter !== "all" && product.stockStatus !== statusFilter) return false;
      if (!q) return true;
      return [product.name, product.sku, product.slug, product.brand]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(q));
    });
    return [...filtered].sort((a, b) => {
      const key = (product: CatalogProduct) =>
        `${product.category}/${product.subSlug || ""}/${product.childSlug || ""}/${product.name}`;
      return key(a).localeCompare(key(b));
    });
  }, [products, query, mainFilter, statusFilter]);

  const visibleIds = useMemo(() => new Set(visible.map((product) => product.id)), [visible]);
  const selectedVisible = selected.filter((id) => visibleIds.has(id));
  const allSelected = visible.length > 0 && selectedVisible.length === visible.length;

  const toggleAll = () => {
    setSelected(allSelected ? [] : visible.map((product) => product.id));
  };
  const toggleOne = (id: string) => {
    setSelected((previous) => (previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]));
  };

  const bulkTargets = (): string[] | null => {
    if (selectedVisible.length > 0) return selectedVisible;
    if (visible.length === 0) {
      setNotice("No products match the current search or filter.");
      return null;
    }
    const confirmed = window.confirm(
      `No product is ticked.\n\nApply this change to all ${visible.length} products currently shown?`
    );
    if (!confirmed) {
      setNotice("Tick products below first, or keep no ticks and press Apply to update every shown product.");
      return null;
    }
    return visible.map((product) => product.id);
  };

  const patchSelected = (ids: string[], patch: (product: CatalogProduct) => Partial<CatalogProduct>) => {
    const targets = new Set(ids);
    let count = 0;
    for (const product of products) {
      if (!targets.has(product.id)) continue;
      saveProduct({ ...product, ...patch(product) });
      count += 1;
    }
    return count;
  };

  const applyCategories = () => {
    if (!bulkMain && !bulkSub && !bulkChild) {
      setNotice("Pick a main, sub or child category first.");
      return;
    }
    const ids = bulkTargets();
    if (!ids) return;
    const count = patchSelected(ids, (product) => ({
      category: bulkMain || product.category,
      subSlug: bulkSub ? bulkSub : bulkMain ? "" : product.subSlug,
      childSlug: bulkChild ? bulkChild : bulkSub || bulkMain ? "" : product.childSlug,
    }));
    setNotice(`Updated categories for ${count} product${count === 1 ? "" : "s"}.`);
  };

  const applyStock = () => {
    if (!bulkStock) {
      setNotice("Pick a stock status first.");
      return;
    }
    const ids = bulkTargets();
    if (!ids) return;
    const status = bulkStock as StockStatus;
    const count = patchSelected(ids, () => ({ stockStatus: status }));
    setNotice(`Stock status set to "${STOCK_STATUS_LABELS[status]}" for ${count} product${count === 1 ? "" : "s"}.`);
  };

  const applyPricing = () => {
    const regular = Number(bulkRegular.replace(/[^\d]/g, ""));
    const sale = bulkSale ? Number(bulkSale.replace(/[^\d]/g, "")) : null;
    if (!bulkRegular && !bulkSale && !bulkClearSale) {
      setNotice("Enter a regular or sale price, or tick clear sale.");
      return;
    }
    const ids = bulkTargets();
    if (!ids) return;
    const count = patchSelected(ids, (product) => {
      const nextRegular = bulkRegular ? regular : product.regularPrice;
      let nextSale = product.salePrice;
      if (bulkClearSale) nextSale = null;
      else if (bulkSale) nextSale = sale;
      return {
        regularPrice: nextRegular,
        price: nextSale ?? nextRegular,
        salePrice: nextSale,
        oldPrice: nextSale ?? undefined,
      };
    });
    setNotice(`Pricing updated for ${count} product${count === 1 ? "" : "s"}.`);
  };

  const applyDiscount = () => {
    const amount = Number(bulkDiscount.replace(/[^\d.]/g, ""));
    if (!amount || amount <= 0) {
      setNotice("Enter a discount value first.");
      return;
    }
    const ids = bulkTargets();
    if (!ids) return;
    const count = patchSelected(ids, (product) => {
      const regular = product.regularPrice || product.price;
      const sale =
        bulkDiscountKind === "percent"
          ? Math.max(0, Math.round(regular * (1 - amount / 100)))
          : Math.max(0, regular - amount);
      return { salePrice: sale, price: sale, oldPrice: sale };
    });
    setNotice(
      `${bulkDiscountKind === "percent" ? `${amount}%` : formatBDT(amount)} discount applied to ${count} product${count === 1 ? "" : "s"}.`
    );
  };

  const applySelectionAction = () => {
    if (!bulkSelectionAction) {
      setNotice("Pick an action for the selected products first.");
      return;
    }
    const ids = bulkTargets();
    if (!ids) return;
    if (bulkSelectionAction === "delete") {
      if (
        !window.confirm(
          `Delete ${ids.length} selected product${ids.length === 1 ? "" : "s"}? This only affects this browser.`
        )
      )
        return;
      ids.forEach((id) => deleteProduct(id));
      setNotice(`Deleted ${ids.length} product${ids.length === 1 ? "" : "s"}.`);
    } else if (bulkSelectionAction === "hide" || bulkSelectionAction === "show") {
      const active = bulkSelectionAction === "show";
      const count = patchSelected(ids, () => ({ active }));
      setNotice(`${count} product${count === 1 ? "" : "s"} ${active ? "shown" : "hidden"}.`);
    }
    setSelected([]);
    setBulkSelectionAction("");
  };

  const handleDuplicate = (product: CatalogProduct) => {
    const copy = duplicateProduct(product.id);
    setNotice(copy ? `Duplicated "${product.name}" as "${copy.name}".` : "Could not duplicate this product.");
  };

  const totals = {
    all: products.length,
    active: products.filter((product) => product.active).length,
    hidden: products.filter((product) => !product.active).length,
    out: products.filter((product) => product.stockStatus === "out-of-stock").length,
  };

  const bulkSubs = bulkMain ? childCategories(categories, mains.find((main) => main.slug === bulkMain)?.id ?? null) : [];
  const bulkChildren = bulkSub
    ? childCategories(categories, bulkSubs.find((sub) => sub.slug === bulkSub)?.id ?? null)
    : [];
  const bulkMainOptions = mains;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Catalog</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Products</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            {products.length} products. Tick products below, then press an Apply button to update categories, stock,
            pricing, discounts — or delete several at once.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(242,89,28,0.9)] transition hover:from-brand-800 hover:to-brand-700"
        >
          <Plus size={14} /> Add product
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {(
          [
            { key: "all", label: "All products", value: totals.all },
            { key: "active", label: "Active", value: totals.active },
            { key: "hidden", label: "Hidden", value: totals.hidden },
            { key: "out-of-stock", label: "Out of stock", value: totals.out },
          ] as { key: "all" | "active" | "hidden" | "out-of-stock"; label: string; value: number }[]
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setStatusFilter(item.key === "all" || item.key === "out-of-stock" ? item.key : statusFilter)}
            className={cn(
              "rounded-xl border px-3 py-2.5 text-left transition",
              (item.key === "all" && mainFilter === "all" && statusFilter === "all") ||
                statusFilter === item.key
                ? "border-brand-300 bg-brand-50/70 ring-1 ring-brand-200"
                : "border-ink-100 bg-white hover:border-ink-200"
            )}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">{item.label}</p>
            <p className="mt-0.5 font-display text-[19px] font-extrabold text-ink-900">{item.value}</p>
          </button>
        ))}
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-semibold text-emerald-800">
          {notice}
          <button type="button" onClick={() => setNotice(null)} className="text-[11px] font-bold text-emerald-700">
            Dismiss
          </button>
        </div>
      )}

      <AdminCard
        title="All products"
        description={`${selectedVisible.length} selected${query || mainFilter !== "all" || statusFilter !== "all" ? ` · ${visible.length} shown` : ""}. The tile order here is the order shown on the storefront.`}
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <label className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, SKU, slug or brand…"
              className="field h-9 w-full py-0 pl-9 text-[12.5px]"
            />
          </label>
          <select value={mainFilter} onChange={(event) => setMainFilter(event.target.value)} className={selectClass}>
            <option value="all">All categories</option>
            {mains.map((main) => (
              <option key={main.id} value={main.slug}>
                {main.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as "all" | StockStatus)}
            className={selectClass}
          >
            <option value="all">All status</option>
            {(Object.keys(STOCK_STATUS_LABELS) as StockStatus[]).map((status) => (
              <option key={status} value={status}>
                {STOCK_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4 flex items-center gap-1.5 overflow-x-auto rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2 [scrollbar-width:thin]">
          <select
            value={bulkMain}
            onChange={(event) => {
              setBulkMain(event.target.value);
              setBulkSub("");
              setBulkChild("");
            }}
            className={bulkSelectClass}
            title="Main category"
            aria-label="Main category for selected products"
          >
            <option value="">Category — keep</option>
            {bulkMainOptions.map((main) => (
              <option key={main.id} value={main.slug}>
                {main.name}
              </option>
            ))}
          </select>
          <select
            value={bulkSub}
            onChange={(event) => {
              setBulkSub(event.target.value);
              setBulkChild("");
            }}
            className={bulkSelectClass}
            disabled={!bulkMain}
            title="Sub category"
            aria-label="Sub category for selected products"
          >
            <option value="">Subcategory — keep</option>
            {bulkSubs.map((sub) => (
              <option key={sub.id} value={sub.slug}>
                {sub.name}
              </option>
            ))}
          </select>
          <select
            value={bulkChild}
            onChange={(event) => setBulkChild(event.target.value)}
            className={bulkSelectClass}
            disabled={!bulkSub}
            title="Child category"
            aria-label="Child category for selected products"
          >
            <option value="">Child — keep</option>
            {bulkChildren.map((child) => (
              <option key={child.id} value={child.slug}>
                {child.name}
              </option>
            ))}
          </select>
          <button type="button" onClick={applyCategories} className={applyClass}>
            Apply
          </button>

          <span className={bulkDividerClass} />

          <select
            value={bulkStock}
            onChange={(event) => setBulkStock(event.target.value as "" | StockStatus)}
            className={bulkSelectClass}
            title="Stock status"
            aria-label="Stock status for selected products"
          >
            <option value="">Stock — keep</option>
            {(Object.keys(STOCK_STATUS_LABELS) as StockStatus[]).map((status) => (
              <option key={status} value={status}>
                {STOCK_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
          <button type="button" onClick={applyStock} className={applyClass}>
            Apply
          </button>

          <span className={bulkDividerClass} />

          <input
            value={bulkRegular}
            onChange={(event) => setBulkRegular(event.target.value)}
            placeholder="Regular ৳"
            inputMode="numeric"
            className={bulkInputClass}
          />
          <input
            value={bulkSale}
            onChange={(event) => setBulkSale(event.target.value)}
            placeholder="Sale ৳"
            inputMode="numeric"
            className={bulkInputClass}
          />
          <label
            className="flex shrink-0 items-center gap-1.5 text-[10.5px] font-semibold text-ink-600"
            title="Clear the sale price for selected products"
          >
            <input
              type="checkbox"
              checked={bulkClearSale}
              onChange={(event) => setBulkClearSale(event.target.checked)}
              className="h-3.5 w-3.5 accent-brand-600"
            />
            Clear
          </label>
          <button type="button" onClick={applyPricing} className={applyClass}>
            Apply
          </button>

          <span className={bulkDividerClass} />

          <input
            value={bulkDiscount}
            onChange={(event) => setBulkDiscount(event.target.value)}
            placeholder="e.g. 10"
            inputMode="decimal"
            className={bulkInputClass}
          />
          <select
            value={bulkDiscountKind}
            onChange={(event) => setBulkDiscountKind(event.target.value as "percent" | "flat")}
            className={bulkSelectClass}
          >
            <option value="percent">% off</option>
            <option value="flat">৳ off</option>
          </select>
          <button type="button" onClick={applyDiscount} className={applyClass}>
            Apply
          </button>

          <span className={bulkDividerClass} />

          <select
            value={bulkSelectionAction}
            onChange={(event) => setBulkSelectionAction(event.target.value)}
            className={bulkSelectClass}
            title="Bulk action"
            aria-label="Bulk action for selected products"
          >
            <option value="">Bulk action…</option>
            <option value="show">Show selected</option>
            <option value="hide">Hide selected</option>
            <option value="delete">Delete selected</option>
          </select>
          <button type="button" onClick={applySelectionAction} className={applyClass}>
            Apply
          </button>

          <span
            className={cn(
              "ml-auto shrink-0 pl-2 text-[11px] font-bold",
              selectedVisible.length > 0 ? "text-brand-600" : "text-ink-400"
            )}
            title={selectedVisible.length > 0 ? undefined : `Nothing ticked — Apply updates all ${visible.length} shown products`}
          >
            {selectedVisible.length > 0 ? `${selectedVisible.length} selected` : "0 selected · Apply = all shown"}
          </span>
        </div>

        {!mounted ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-12 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-8 text-center text-[12px] text-ink-500">
            {products.length === 0
              ? "No products yet — add your first product."
              : query.trim()
                ? `No products match "${query}".`
                : "No products match these filters."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="border-b border-ink-100 text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">
                  <th className="w-8 pb-2 pr-2">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Select all products"
                      className="h-3.5 w-3.5 accent-brand-600"
                    />
                  </th>
                  <th className="pb-2 pr-3">Product</th>
                  <th className="pb-2 pr-3">SKU</th>
                  <th className="pb-2 pr-3">Category</th>
                  <th className="pb-2 pr-3">Brand</th>
                  <th className="pb-2 pr-3 text-right">Price</th>
                  <th className="pb-2 pr-3">Stock</th>
                  <th className="pb-2 pr-3">Status</th>
                  <th className="pb-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => {
                  const names = categoryNames(categories, product);
                  const isSelected = selected.includes(product.id);
                  return (
                    <tr
                      key={product.id}
                      className={cn("border-b border-ink-50 last:border-0", isSelected && "bg-brand-50/50")}
                    >
                      <td className="py-2.5 pr-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(product.id)}
                          aria-label={`Select ${product.name}`}
                          className="h-3.5 w-3.5 accent-brand-600"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URLs */}
                          <img
                            src={product.images[0]}
                            alt=""
                            className="h-10 w-10 rounded-lg border border-ink-100 object-contain p-1"
                          />
                          <Link
                            href={`/admin/products/edit/${product.id}`}
                            className="max-w-[220px] truncate text-[12px] font-bold text-ink-900 hover:text-brand-700"
                          >
                            {product.name}
                          </Link>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] text-ink-500">{product.sku || "—"}</td>
                      <td className="py-2.5 pr-3 text-[11px] text-ink-600">
                        <span className="font-semibold">{names.main}</span>
                        {names.sub && <span className="block text-[10px] text-ink-400">└ {names.sub}</span>}
                        {names.child && <span className="block text-[10px] text-ink-400">&nbsp;&nbsp;└ {names.child}</span>}
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] text-ink-600">{brandName(product.brand)}</td>
                      <td className="py-2.5 pr-3 text-right text-[12px] font-bold text-ink-900">
                        {product.callForPrice ? (
                          <span className="text-[11px] font-semibold text-amber-600">Call for price</span>
                        ) : (
                          <>
                            {product.salePrice != null && (
                              <span className="mr-1 text-[10.5px] font-medium text-ink-400 line-through">
                                {formatBDT(product.regularPrice || product.price)}
                              </span>
                            )}
                            {formatBDT(product.salePrice ?? product.price)}
                          </>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={cn("rounded-md px-2 py-0.5 text-[10px] font-bold ring-1", statusTone[product.stockStatus])}
                        >
                          {STOCK_STATUS_LABELS[product.stockStatus]}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase",
                            product.active ? "bg-emerald-50 text-emerald-600" : "bg-ink-100 text-ink-400"
                          )}
                        >
                          {product.active ? "Active" : "Hidden"}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center justify-end">
                          <button
                            type="button"
                            aria-label={`Duplicate ${product.name}`}
                            onClick={() => handleDuplicate(product)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                          >
                            <Copy size={14} />
                          </button>
                          <Link
                            href={`/admin/products/edit/${product.id}`}
                            aria-label={`Edit ${product.name}`}
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 transition hover:bg-brand-50 hover:text-brand-700"
                          >
                            <Pencil size={14} />
                          </Link>
                          <button
                            type="button"
                            aria-label={`Delete ${product.name}`}
                            onClick={() => {
                              if (window.confirm(`Delete "${product.name}"? This only affects this browser.`))
                                deleteProduct(product.id);
                            }}
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
