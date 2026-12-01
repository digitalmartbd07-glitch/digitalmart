"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ImageIcon, Info, Plus, Save, Star, Trash2, X } from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import {
  catalogId,
  childCategories,
  slugify,
  STOCK_STATUS_LABELS,
  type CatalogProduct,
  type StockStatus,
} from "@/lib/catalog";
import { AdminCard, AdminInput } from "../ui";
import { RichTextEditor } from "./rich-text-editor";
import { uploadImageFile } from "@/lib/image";
import { cn } from "@/lib/utils";

function ImageField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <div className="flex items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <ImageIcon size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="/images/products/x.png or https://…"
            className="field h-9 w-full min-w-0 py-0 pl-8 text-[12px]"
          />
        </label>
        <label
          className={cn(
            "flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-ink-600 transition",
            busy ? "cursor-wait opacity-60" : "cursor-pointer hover:border-brand-300 hover:text-brand-700"
          )}
        >
          <Plus size={12} /> {busy ? "Uploading…" : "Upload"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setBusy(true);
              void uploadImageFile(file)
                .then(onChange)
                .finally(() => setBusy(false));
            }}
          />
        </label>
      </div>
      {hint && <span className="mt-1 block text-[10.5px] text-ink-400">{hint}</span>}
      {busy && <span className="mt-1 block text-[10.5px] font-semibold text-brand-600">Uploading image…</span>}
      {value && (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URLs
        <img src={value} alt="" className="mt-2 h-20 rounded-lg border border-ink-100 object-contain p-1" />
      )}
    </div>
  );
}

const MAX_PRODUCT_IMAGES = 12;

function emptyProduct(mainSlug: string, brandSlug: string): CatalogProduct {  return {
    id: "",
    slug: "",
    name: "",
    brand: brandSlug,
    category: mainSlug,
    price: 0,
    rating: 4.5,
    reviewCount: 0,
    stock: 10,
    sku: "",
    images: ["/file.svg"],
    short: "",
    description: [],
    highlights: [],
    specs: [],
    warranty: "1-year official warranty",
    sold: 0,
    active: true,
    stockStatus: "in-stock",
    regularPrice: 0,
    salePrice: null,
    rewardPoints: 0,
    callForPrice: false,
    banner: null,
    extraOffer: null,
    shortHtml: "",
    longHtml: "",
    adminSpecs: [],
    subSlug: "",
    childSlug: "",
  };
}

export function ProductForm({ productId }: { productId?: string }) {
  const { mounted, products } = useCatalog();

  if (!mounted) {
    return (
      <div className="space-y-4">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-ink-100" />
        <div className="h-40 animate-pulse rounded-2xl bg-ink-100" />
        <div className="h-56 animate-pulse rounded-2xl bg-ink-100" />
      </div>
    );
  }

  const existing = productId ? products.find((product) => product.id === productId) : undefined;
  if (productId && !existing) {
    return (
      <div className="rounded-2xl border border-dashed border-ink-200 bg-ink-50/60 px-5 py-10 text-center">
        <p className="text-[13px] font-bold text-ink-800">This product is not in this browser&apos;s catalog.</p>
        <p className="mt-1 text-[12px] text-ink-500">It may have been deleted, or it lives in another browser.</p>
        <Link href="/admin/products" className="mt-4 inline-flex rounded-lg bg-ink-900 px-4 py-2 text-[12px] font-bold text-white">
          Back to products
        </Link>
      </div>
    );
  }

  return <ProductFormBody key={productId ?? "new"} existing={existing} />;
}

function ProductFormBody({ existing }: { existing?: CatalogProduct }) {
  const router = useRouter();
  const { categories, attributes, brands, saveProduct, saveAttribute } = useCatalog();

  const mains = useMemo(() => childCategories(categories, null), [categories]);
  const [form, setForm] = useState<CatalogProduct>(() =>
    existing ? { ...existing } : emptyProduct(mains[0]?.slug ?? "", brands[0]?.slug ?? "")
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(existing?.slug));
  const [saved, setSaved] = useState(false);

  const subs = childCategories(categories, categories.find((category) => category.slug === form.category)?.id ?? null);
  const selectedSub = form.subSlug ? subs.find((category) => category.slug === form.subSlug) : undefined;
  const children = selectedSub ? childCategories(categories, selectedSub.id) : [];

  const patch = (partial: Partial<CatalogProduct>) => {
    setForm((previous) => ({ ...previous, ...partial }));
    setSaved(false);
  };

  const submit = () => {
    if (!form.name.trim()) {
      window.alert("Product title is required.");
      return;
    }
    if (!form.category) {
      window.alert("Choose a main category.");
      return;
    }
    const sku = form.sku.trim() || `DM-${Date.now().toString(36).toUpperCase().slice(-8)}`;
    const slug = form.slug.trim() || slugify(form.name);
    const specs = form.adminSpecs
      .filter((spec) => spec.name.trim() && spec.value.trim())
      .map((spec) => ({ id: spec.id || catalogId("spec"), name: spec.name.trim(), value: spec.value.trim() }));
    const product: CatalogProduct = {
      ...form,
      id: form.id || catalogId("prod"),
      sku,
      slug,
      category: form.category,
      subSlug: form.subSlug,
      adminSpecs: specs,
      specs: specs.map((spec) => ({ label: spec.name, value: spec.value })),
      short: form.shortHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 220),
      description: form.longHtml
        ? [form.longHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400)]
        : [],
    };
    saveProduct(product);
    for (const spec of specs) {
      const known = attributes.find((attribute) => attribute.name.toLowerCase() === spec.name.toLowerCase());
      if (known) {
        if (!known.values.includes(spec.value)) {
          saveAttribute({ ...known, values: [...known.values, spec.value] });
        }
      } else {
        saveAttribute({ id: catalogId("attr"), name: spec.name, values: [spec.value] });
      }
    }
    setSaved(true);
    window.setTimeout(() => router.push("/admin/products"), 700);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Catalog · {existing ? "Edit product" : "Add product"}</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">
            {existing ? form.name || "Edit product" : "Add a new product"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            <ArrowLeft size={13} /> Back to products
          </Link>
          <button
            type="button"
            onClick={submit}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-4 py-2 text-[12px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(0,38,175,0.9)] transition hover:from-brand-800 hover:to-brand-700"
          >
            <Save size={13} /> {saved ? "Saved" : "Save product"}
          </button>
        </div>
      </div>

      <AdminCard title="Basic information" description="Title, URL, categorisation and brand.">
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminInput label="Product title *" value={form.name} onChange={(name) => patch({ name, ...(slugTouched ? {} : { slug: slugify(name) }) })} placeholder="e.g. Lenovo IdeaPad Slim 3" />
          <AdminInput
            label="SKU"
            value={form.sku}
            onChange={(sku) => patch({ sku })}
            placeholder="Leave blank to auto-generate"
          />
          <AdminInput label="Slug (URL)" value={form.slug} onChange={(slug) => { setSlugTouched(true); patch({ slug: slugify(slug) }); }} placeholder="auto-from-title" hint={`/product/${form.slug || "auto-from-title"}`} />
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Brand</span>
            <select value={form.brand} onChange={(event) => patch({ brand: event.target.value })} className="field h-9 w-full py-0 text-[12.5px]">
              {!brands.some((brand) => brand.slug === form.brand) && form.brand && (
                <option value={form.brand}>{form.brand}</option>
              )}
              {brands.map((brand) => (
                <option key={brand.slug} value={brand.slug}>
                  {brand.name}
                  {brand.visible ? "" : " (hidden)"}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Main category *</span>
            <select value={form.category} onChange={(event) => patch({ category: event.target.value, subSlug: "", childSlug: "" })} className="field h-9 w-full py-0 text-[12.5px]">
              {mains.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Sub category</span>
            <select value={form.subSlug} onChange={(event) => patch({ subSlug: event.target.value, childSlug: "" })} className="field h-9 w-full py-0 text-[12.5px]">
              <option value="">None</option>
              {subs.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Child category</span>
            <select value={form.childSlug} onChange={(event) => patch({ childSlug: event.target.value })} className="field h-9 w-full py-0 text-[12.5px]">
              <option value="">None</option>
              {children.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={form.active}
                onClick={() => patch({ active: !form.active })}
                className={cn("relative h-6 w-11 shrink-0 rounded-full transition", form.active ? "bg-brand-600" : "bg-ink-200")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", form.active ? "left-[22px]" : "left-0.5")} />
              </button>
              <span className="text-[12px] font-semibold text-ink-700">
                Visible on website {form.active ? "(Active)" : "(Hidden)"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={form.badge === "new"}
                onClick={() => patch({ badge: form.badge === "new" ? undefined : "new" })}
                className={cn("relative h-6 w-11 shrink-0 rounded-full transition", form.badge === "new" ? "bg-brand-600" : "bg-ink-200")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", form.badge === "new" ? "left-[22px]" : "left-0.5")} />
              </button>
              <span className="text-[12px] font-semibold text-ink-700">New arrival (show in homepage &quot;New products&quot; section)</span>
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Stock status</span>
            <select value={form.stockStatus} onChange={(event) => patch({ stockStatus: event.target.value as StockStatus })} className="field h-9 w-full py-0 text-[12.5px]">
              {(Object.keys(STOCK_STATUS_LABELS) as StockStatus[]).map((status) => (
                <option key={status} value={status}>
                  {STOCK_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </AdminCard>

      <AdminCard title="Pricing" description="Regular and offer price in taka, reward points per unit sold, or hide the price behind a phone number.">
        <div className="grid gap-3 sm:grid-cols-3">
          <AdminInput label="Regular price (৳)" value={String(form.regularPrice)} onChange={(value) => patch({ regularPrice: Number(value.replace(/[^\d]/g, "")) || 0 })} />
          <AdminInput
            label="Sale / offer price (৳)"
            value={form.salePrice ? String(form.salePrice) : ""}
            onChange={(value) => patch({ salePrice: value ? Number(value.replace(/[^\d]/g, "")) : null })}
            placeholder="Optional"
          />
          <AdminInput label="Reward points" value={String(form.rewardPoints)} onChange={(value) => patch({ rewardPoints: Number(value.replace(/[^\d]/g, "")) || 0 })} hint="Per unit sold" />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={form.callForPrice}
            onClick={() => patch({ callForPrice: !form.callForPrice })}
            className={cn("relative h-6 w-11 shrink-0 rounded-full transition", form.callForPrice ? "bg-brand-600" : "bg-ink-200")}
          >
            <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", form.callForPrice ? "left-[22px]" : "left-0.5")} />
          </button>
          <span className="text-[12px] font-semibold text-ink-700">Call for price — hide the price and show a phone number instead</span>
        </div>
        <div className="mt-3 grid gap-3 border-t border-ink-100 pt-3 sm:grid-cols-[200px_1fr]">
          <AdminInput
            label="Save extra (৳)"
            value={form.extraOffer?.amount ? String(form.extraOffer.amount) : ""}
            onChange={(value) =>
              patch({
                extraOffer: value
                  ? { amount: Number(value.replace(/[^\d]/g, "")) || 0, label: form.extraOffer?.label ?? "" }
                  : null,
              })
            }
            placeholder="Optional"
            hint="Extra saving shown on the product page."
          />
          <AdminInput
            label="Offer label"
            value={form.extraOffer?.label ?? ""}
            onChange={(label) => patch({ extraOffer: { amount: form.extraOffer?.amount ?? 0, label } })}
            placeholder="e.g. Bank offer, coupon SAVE500, free delivery"
            hint="Appears after the amount: Save extra ৳500 — Bank offer."
          />
        </div>
      </AdminCard>

      <AdminCard title="Product images" description="Main image plus gallery images — up to 12 per product. The gallery shows hover zoom, a click-to-preview lightbox and thumbnails.">
        <div className="grid gap-4 lg:grid-cols-2">
          <ImageField label="Main image" value={form.images[0] ?? ""} onChange={(image) => patch({ images: [image, ...form.images.slice(1)] })} hint="Upload a file or paste an image URL." />
          <div>
            <span className="mb-1 flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
              <span>More images</span>
              <span className={form.images.length >= MAX_PRODUCT_IMAGES ? "text-deal-500" : "text-ink-400"}>
                {form.images.length}/{MAX_PRODUCT_IMAGES}
              </span>
            </span>
            <div className="space-y-2">
              {form.images.slice(1).map((image, index) => (
                <div key={index} className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied URLs */}
                  <img src={image} alt="" className="h-9 w-9 rounded-lg border border-ink-100 object-contain p-0.5" />
                  <input
                    value={image}
                    onChange={(event) =>
                      patch({ images: form.images.map((item, itemIndex) => (itemIndex === index + 1 ? event.target.value : item)) })
                    }
                    className="field h-9 min-w-0 flex-1 py-0 text-[12px]"
                  />
                  <button
                    type="button"
                    aria-label="Set as main image"
                    title="Set as main"
                    onClick={() =>
                      patch({ images: [image, ...form.images.filter((_, itemIndex) => itemIndex !== index + 1)] })
                    }
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-amber-500 transition hover:bg-amber-50"
                  >
                    <Star size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="Move image left"
                    onClick={() => {
                      if (index === 0) return;
                      const next = [...form.images];
                      [next[index], next[index + 1]] = [next[index + 1], next[index]];
                      patch({ images: next });
                    }}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 disabled:opacity-30"
                    disabled={index === 0}
                  >
                    <ArrowLeft size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="Move image right"
                    onClick={() => {
                      if (index + 2 >= form.images.length) return;
                      const next = [...form.images];
                      [next[index + 1], next[index + 2]] = [next[index + 2], next[index + 1]];
                      patch({ images: next });
                    }}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 disabled:opacity-30"
                    disabled={index + 2 >= form.images.length}
                  >
                    <ArrowRight size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => patch({ images: form.images.filter((_, itemIndex) => itemIndex !== index + 1) })}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
              {form.images.length < MAX_PRODUCT_IMAGES ? (
                <AddImageRow
                  onAdd={(image) =>
                    patch({ images: form.images.length >= MAX_PRODUCT_IMAGES ? form.images : [...form.images, image] })
                  }
                />
              ) : (
                <p className="rounded-lg border border-dashed border-ink-200 bg-ink-50/60 px-3 py-2 text-[10.5px] text-ink-400">
                  Gallery is full — 12 images is the maximum. Remove one to add another.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-ink-100 bg-ink-50/50 p-3.5">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Product page banner (optional)</p>
          <p className="mt-1 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-ink-500">
            <Info size={12} className="mt-0.5 shrink-0" />
            Shown under this product&apos;s image gallery. Leave empty to use the global banner from Settings → Product banner.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <ImageField label="Banner image" value={form.banner?.image ?? ""} onChange={(image) => patch({ banner: image ? { image, link: form.banner?.link ?? "", opacity: form.banner?.opacity ?? 100 } : null })} />
            <AdminInput label="Banner link (optional)" value={form.banner?.link ?? ""} onChange={(link) => patch({ banner: form.banner ? { ...form.banner, link } : null })} placeholder="https://…" />
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Banner opacity · {form.banner?.opacity ?? 100}%
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={form.banner?.opacity ?? 100}
                onChange={(event) => patch({ banner: form.banner ? { ...form.banner, opacity: Number(event.target.value) } : null })}
                aria-label="Product banner opacity"
                disabled={!form.banner?.image}
                className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <span className="mt-1 block text-[10px] text-ink-400">100% shows the banner fully; lower fades it out.</span>
            </label>
          </div>
        </div>
      </AdminCard>

      <AdminCard title="Descriptions" description="Short and long description with full formatting — fonts, sizes, colours, images and video.">
        <RichTextEditor label="Short description" value={form.shortHtml} onChange={(shortHtml) => patch({ shortHtml })} />
        <div className="mt-4">
          <RichTextEditor label="Long description" value={form.longHtml} onChange={(longHtml) => patch({ longHtml })} tall />
        </div>
      </AdminCard>

      <AdminCard
        title="Specifications / filter attributes"
        description="Saved attributes appear as suggestions while you type. They stay saved when you edit or duplicate this product."
      >
        <datalist id="admin-attr-names">
          {attributes.map((attribute) => (
            <option key={attribute.id} value={attribute.name} />
          ))}
        </datalist>
        <div className="space-y-2">
          {form.adminSpecs.map((spec, index) => (
            <div key={spec.id} className="flex flex-wrap items-center gap-2">
              <input
                list="admin-attr-names"
                value={spec.name}
                onChange={(event) =>
                  patch({
                    adminSpecs: form.adminSpecs.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, name: event.target.value } : item
                    ),
                  })
                }
                placeholder="Attribute (e.g. RAM)"
                aria-label={`Attribute ${index + 1} name`}
                className="field h-9 min-w-0 flex-1 py-0 text-[12.5px] sm:max-w-[240px]"
              />
              <input
                value={spec.value}
                onChange={(event) =>
                  patch({
                    adminSpecs: form.adminSpecs.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, value: event.target.value } : item
                    ),
                  })
                }
                placeholder="Value (e.g. 16 GB DDR5)"
                aria-label={`Attribute ${index + 1} value`}
                className="field h-9 min-w-0 flex-[2] py-0 text-[12.5px]"
              />
              <button
                type="button"
                aria-label="Remove attribute"
                onClick={() => patch({ adminSpecs: form.adminSpecs.filter((_, itemIndex) => itemIndex !== index) })}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => patch({ adminSpecs: [...form.adminSpecs, { id: catalogId("spec"), name: "", value: "" }] })}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-3 py-2.5 text-[12px] font-semibold text-ink-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
          >
            <Plus size={13} /> Add attribute
          </button>
        </div>
      </AdminCard>

      <div className="flex items-center justify-end gap-2 pb-4">
        <Link href="/admin/products" className="rounded-lg border border-ink-200 bg-white px-4 py-2 text-[12px] font-semibold text-ink-700 transition hover:border-ink-300">
          Cancel
        </Link>
        <button
          type="button"
          onClick={submit}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-5 py-2 text-[12px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(0,38,175,0.9)] transition hover:from-brand-800 hover:to-brand-700"
        >
          <Save size={13} /> {saved ? "Saved" : "Save product"}
        </button>
      </div>
    </div>
  );
}

function AddImageRow({ onAdd }: { onAdd: (image: string) => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <input
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        placeholder="Paste image URL…"
        className="field h-9 min-w-0 flex-1 py-0 text-[12px]"
      />
      <label
        className={cn(
          "flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-ink-600 transition",
          busy ? "cursor-wait opacity-60" : "cursor-pointer hover:border-brand-300 hover:text-brand-700"
        )}
      >
        <Plus size={12} /> {busy ? "Uploading…" : "Upload"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setBusy(true);
            void uploadImageFile(file)
              .then(onAdd)
              .finally(() => setBusy(false));
          }}
        />
      </label>
      <button
        type="button"
        onClick={() => {
          if (url.trim()) onAdd(url.trim());
          setUrl("");
        }}
        className="rounded-lg bg-ink-100 px-3 py-2 text-[11px] font-bold text-ink-700 transition hover:bg-ink-200"
      >
        Add
      </button>
    </div>
  );
}
