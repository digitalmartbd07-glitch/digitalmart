"use client";

import Link from "next/link";
import { ArrowUpRight, Info, Shapes } from "lucide-react";
import { defaultSiteSettings } from "@/lib/site-settings";
import { categories } from "@/lib/data";
import { AdminCard, StageControls } from "./ui";
import { LinkListEditor } from "./link-list-editor";
import { useStagedSettings } from "./use-staged-settings";
import { cn } from "@/lib/utils";

export function NavigationEditor() {
  const { settings, update, editing, beginDraft } = useStagedSettings();
  const visible = settings.nav.filter((item) => item.visible && item.label.trim());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Navigation</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Categories</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Only these category links appear in the header strip and the mobile menu. Add, rename, reorder, hide or
            delete any of them.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StageControls editing={editing} onBegin={beginDraft} />
          <button
            type="button"
            onClick={() => update((previous) => ({ ...previous, nav: defaultSiteSettings.nav }))}
            className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            Restore built-in categories
          </button>
        </div>
      </div>

      <AdminCard
        title="Header preview"
        description="Exactly how the category row will look on a desktop storefront."
      >
        {visible.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
            No visible categories. The category row will be hidden until you add one.
          </p>
        ) : (
          <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-ink-100 bg-white px-3 py-2.5">
            {visible.map((item) => (
              <span
                key={item.id}
                className="shrink-0 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-ink-600 ring-1 ring-inset ring-ink-100"
              >
                {item.label}
              </span>
            ))}
          </div>
        )}
        <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-ink-400">
          <Shapes size={12} />
          Hidden items stay in the list below but are removed from the storefront.
        </p>
      </AdminCard>

      <AdminCard
        title="Category links"
        description="Drag-free reordering with the arrow buttons. Links can point to built-in categories, filtered products or any custom page."
      >
        <LinkListEditor
          items={settings.nav}
          onChange={(nav) => update((previous) => ({ ...previous, nav }))}
          addLabel="Add category link"
          newItem={{ label: "New category", href: "/category/laptops" }}
          labelPlaceholder="Category name"
          hrefPlaceholder="/category/laptops"
        />
      </AdminCard>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
          <p className="flex items-center gap-1.5 text-[12px] font-bold text-brand-800">
            <Info size={14} />
            Built-in category pages
          </p>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-brand-900/70">
            The catalogue ships with {categories.length} categories. Renaming a link only changes its label — the
            underlying products still live on the same URL.
          </p>
          <Link
            href="/category/laptops"
            className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-700 hover:text-brand-800"
          >
            Open a category page
            <ArrowUpRight size={12} />
          </Link>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-4">
          <p className="text-[12px] font-bold text-ink-800">Choosing a link target</p>
          <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-ink-500">
            <li>
              <code className={cn("rounded bg-ink-50 px-1 py-0.5 text-[10.5px] text-ink-700")}>/category/laptops</code>{" "}
              — a full category page
            </li>
            <li>
              <code className="rounded bg-ink-50 px-1 py-0.5 text-[10.5px] text-ink-700">/products?deal=1</code> — a
              filtered listing
            </li>
            <li>
              <code className="rounded bg-ink-50 px-1 py-0.5 text-[10.5px] text-ink-700">/builder</code> — the PC &
              CCTV configurator
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
