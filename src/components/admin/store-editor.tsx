"use client";

import Link from "next/link";
import { CreditCard, Eye, Image as ImageIcon, Info, Trash2, Truck } from "lucide-react";
import type { IdentitySettings, StoreSettings } from "@/lib/site-settings";
import { formatBDT } from "@/lib/data";
import { AdminCard, AdminImageInput, AdminInput, StageControls, Toggle } from "./ui";
import { useStagedSettings } from "./use-staged-settings";

export function StoreEditor() {
  const { settings, update, editing, beginDraft } = useStagedSettings();
  const { store, identity } = settings;

  const setStore = (patch: Partial<StoreSettings>) => {
    update((previous) => ({ ...previous, store: { ...previous.store, ...patch } }));
  };

  const setIdentity = (patch: Partial<IdentitySettings>) => {
    update((previous) => ({ ...previous, identity: { ...previous.identity, ...patch } }));
  };

  const setBanner = (patch: Partial<IdentitySettings["banner"]>) => {
    update((previous) => ({
      ...previous,
      identity: { ...previous.identity, banner: { ...previous.identity.banner, ...patch } },
    }));
  };

  const setDelivery = (patch: Partial<StoreSettings["delivery"]>) => {
    update((previous) => ({
      ...previous,
      store: {
        ...previous.store,
        delivery: { ...previous.store.delivery, ...patch },
      },
    }));
  };

  const setCharge = (key: "dhaka" | "outside" | "express", value: string) => {
    const amount = Number(value.replace(/[^\d]/g, ""));
    setDelivery({ [key]: Number.isFinite(amount) ? amount : 0 });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Store controls</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Store settings</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Control EMI messaging and delivery charges. Changes save in this browser and apply to the cart, checkout and
            delivery notes immediately.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StageControls editing={editing} onBegin={beginDraft} />
          <Link
            href="/checkout"
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            <Eye size={14} />
            Preview checkout
          </Link>
          {!editing && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Auto-saved
            </span>
          )}
        </div>
      </div>

      <AdminCard
        title="Brand identity"
        description="Store name, tagline and logo shown across the storefront — header, footer, browser tab title and favicon. Leave the logo empty to keep the built-in DigitalMart wordmark."
        action={
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-ink-500">{identity.logoUrl ? "Custom logo" : "Default wordmark"}</span>
            {identity.logoUrl && (
              <button
                type="button"
                onClick={() => setIdentity({ logoUrl: "" })}
                className="inline-flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-ink-500 transition hover:border-red-200 hover:text-red-600"
              >
                <Trash2 size={11} /> Reset logo
              </button>
            )}
          </div>
        }
      >
        <div className="grid gap-3 lg:grid-cols-[1fr_320px] lg:items-start">
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput
                label="Store name"
                value={identity.storeName}
                onChange={(storeName) => setIdentity({ storeName })}
                placeholder="DigitalMart BD"
                hint="Used in the browser tab title and logo label."
              />
              <AdminInput
                label="Tagline"
                value={identity.tagline}
                onChange={(tagline) => setIdentity({ tagline })}
                placeholder="Secure · Smart · Digital"
                hint="Small text under the header logo."
              />
            </div>
            <AdminImageInput
              label="Logo image"
              value={identity.logoUrl}
              onChange={(logoUrl) => setIdentity({ logoUrl })}
              hint="Transparent PNG/SVG works best. Shown in the header and footer."
            />
            <AdminImageInput
              label="Favicon"
              value={identity.faviconUrl}
              onChange={(faviconUrl) => setIdentity({ faviconUrl })}
              hint="Small square icon shown on the browser tab."
            />
          </div>
          <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-400">Storefront preview</p>
            <div className="mt-2 rounded-lg border border-ink-100 bg-white p-4">
              {identity.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URLs
                <img src={identity.logoUrl} alt="" className="h-9 w-auto object-contain" />
              ) : (
                <p className="font-display text-[18px] font-extrabold tracking-tight text-ink-900">
                  {identity.storeName || "DigitalMart BD"}
                </p>
              )}
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-ink-400">
                {identity.tagline || "Secure · Smart · Digital"}
              </p>
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-500">
              <ImageIcon size={12} className="mt-0.5 shrink-0" />
              Upload any size — larger images are automatically resized before saving.
            </p>
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title="Global product banner"
        description="Shown under every product's image gallery. A product can override it with its own banner from the product form."
        action={
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-ink-500">{identity.banner.enabled ? "Visible" : "Hidden"}</span>
            <Toggle
              checked={identity.banner.enabled}
              onChange={(enabled) => setBanner({ enabled })}
              label="Show the global banner on product pages"
            />
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_260px]">
          <div className="space-y-3">
            <AdminImageInput
              label="Banner image"
              value={identity.banner.image}
              onChange={(image) => setBanner({ image })}
              hint="Wide banner image — any size works."
            />
            <AdminInput
              label="Banner link (optional)"
              value={identity.banner.link}
              onChange={(link) => setBanner({ link })}
              placeholder="/offers or https://…"
              hint="Whole banner becomes clickable when a link is set."
            />
          </div>
          <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-400">Preview</p>
            <div className="mt-2 overflow-hidden rounded-lg border border-ink-100 bg-white">
              {identity.banner.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URLs
                <img src={identity.banner.image} alt="" className="h-20 w-full object-cover" />
              ) : (
                <div className="grid h-20 place-items-center bg-gradient-to-br from-ink-100 to-ink-200 text-[10px] font-semibold text-ink-400">
                  No banner image yet
                </div>
              )}
            </div>
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title="EMI display"
        description="EMI is hidden across the storefront right now. Turn this on when instalment plans are ready to advertise."
        action={
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-ink-500">{store.emiEnabled ? "Shown" : "Hidden"}</span>
            <Toggle
              checked={store.emiEnabled}
              onChange={(emiEnabled) => setStore({ emiEnabled })}
              label="Show EMI messaging on the storefront"
            />
          </div>
        }
      >
        <div className="grid gap-3 lg:grid-cols-[1fr_280px] lg:items-start">
          <div>
            <AdminInput
              label="EMI note"
              value={store.emiNote}
              onChange={(emiNote) => setStore({ emiNote })}
              placeholder="0% EMI on selected cards & purchases over ৳20,000"
              hint="Shown in the homepage trust card only while EMI display is enabled."
            />
            <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-800">
              <Info size={13} className="mt-0.5 shrink-0" />
              Keep this off until your bank or gateway EMI agreement is active. Product pages and collections no longer
              mention EMI by default.
            </p>
          </div>
          <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-400">Storefront preview</p>
            <div className="mt-2 flex items-start gap-2.5 rounded-lg border border-ink-100 bg-white p-3">
              <span
                className={
                  store.emiEnabled
                    ? "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600"
                    : "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600"
                }
              >
                <CreditCard size={15} />
              </span>
              <div>
                <p className="text-[11.5px] font-bold text-ink-900">
                  {store.emiEnabled ? "0% EMI available" : "Official warranty"}
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-ink-500">
                  {store.emiEnabled ? store.emiNote || "Add an EMI note above." : "100% genuine products with warranty coverage"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title="Delivery charges"
        description="These amounts are used in the cart, checkout and delivery estimates. The note is shown to customers so location and weight variations are transparent."
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-700 ring-1 ring-brand-100">
            <Truck size={11} /> BDT
          </span>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <AdminInput
            label="Inside Dhaka metro"
            value={String(store.delivery.dhaka)}
            onChange={(value) => setCharge("dhaka", value)}
            hint="24–48 hours"
          />
          <AdminInput
            label="Outside Dhaka"
            value={String(store.delivery.outside)}
            onChange={(value) => setCharge("outside", value)}
            hint="3–5 working days"
          />
          <AdminInput
            label="Express delivery"
            value={String(store.delivery.express)}
            onChange={(value) => setCharge("express", value)}
            hint="Same day inside Dhaka"
          />
        </div>

        <div className="mt-3">
          <AdminInput
            label="Delivery note"
            value={store.delivery.note}
            onChange={(note) => setDelivery({ note })}
            hint="Displayed under the delivery options at checkout and in the cart."
          />
        </div>

        <div className="mt-3 grid gap-2 rounded-xl border border-ink-100 bg-ink-50/50 p-3 sm:grid-cols-3">
          {[
            { label: "Inside Dhaka metro", value: store.delivery.dhaka, eta: "24–48 hours" },
            { label: "Outside Dhaka", value: store.delivery.outside, eta: "3–5 days" },
            { label: "Express delivery", value: store.delivery.express, eta: "Same day" },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-ink-100 bg-white px-3 py-2">
              <p className="text-[10px] font-semibold text-ink-500">{item.label}</p>
              <p className="mt-0.5 font-display text-[15px] font-extrabold text-ink-900">{formatBDT(item.value)}</p>
              <p className="text-[9.5px] text-ink-400">{item.eta}</p>
            </div>
          ))}
        </div>
      </AdminCard>
    </div>
  );
}
