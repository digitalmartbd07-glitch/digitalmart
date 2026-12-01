"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Info, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import { catalogId, childCategories, slugify, type CatalogCategory } from "@/lib/catalog";
import { AdminCard } from "./ui";
import { cn } from "@/lib/utils";

const LEVEL_STYLES = ["bg-brand-700 text-white", "bg-brand-100 text-brand-800", "bg-ink-100 text-ink-600"];
const LEVEL_NAMES = ["Main", "Sub", "Child"];

function CategoryRow({
  category,
  depth,
  mainSlug,
  subSlug,
}: {
  category: CatalogCategory;
  depth: number;
  mainSlug: string;
  subSlug: string;
}) {
  const { categories, products, brands, saveCategory, deleteCategory, moveCategory, saveBrand } = useCatalog();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [addingChild, setAddingChild] = useState(false);
  const [childName, setChildName] = useState("");
  const [brandName, setBrandName] = useState("");

  const children = childCategories(categories, category.id);
  const siblings = categories.filter((item) => item.parentId === category.parentId);
  const siblingIndex = siblings.findIndex((item) => item.id === category.id);
  const canMoveUp = siblingIndex > 0;
  const canMoveDown = siblingIndex >= 0 && siblingIndex < siblings.length - 1;
  const maxDepth = depth >= 2;

  const directProductCount =
    depth === 0
      ? products.filter((product) => product.category === mainSlug && !(product.subSlug || "")).length
      : depth === 1
        ? products.filter(
            (product) =>
              product.category === mainSlug && product.subSlug === subSlug && !(product.childSlug || "")
          ).length
        : products.filter(
            (product) =>
              product.category === mainSlug && product.subSlug === subSlug && product.childSlug === category.slug
          ).length;

  const levelTotal =
    depth === 0
      ? products.filter((product) => product.category === mainSlug).length
      : depth === 1
        ? products.filter((product) => product.category === mainSlug && product.subSlug === subSlug).length
        : directProductCount;

  const hasChildren = children.length > 0;
  const countLabel =
    hasChildren && depth < 2
      ? `${directProductCount} direct · ${levelTotal} total`
      : `${levelTotal} product${levelTotal === 1 ? "" : "s"}`;

  const assignedBrandSlugs = category.brandSlugs ?? [];
  const productBrandSlugs =
    depth === 2
      ? Array.from(
          new Set(
            products
              .filter(
                (product) =>
                  product.category === mainSlug &&
                  product.subSlug === subSlug &&
                  product.childSlug === category.slug
              )
              .map((product) => product.brand)
          )
        )
      : [];
  const displayBrandSlugs =
    depth === 2
      ? [...assignedBrandSlugs, ...productBrandSlugs.filter((item) => !assignedBrandSlugs.includes(item))]
      : [];
  const brandLabel = (brandSlug: string) => brands.find((brand) => brand.slug === brandSlug)?.name ?? brandSlug;

  const addBrand = () => {
    const trimmed = brandName.trim();
    if (!trimmed) return;
    const wantedSlug = slugify(trimmed);
    const existing = brands.find(
      (brand) => brand.slug === wantedSlug || brand.name.toLowerCase() === trimmed.toLowerCase()
    );
    const brandSlug = existing?.slug || wantedSlug || catalogId("brand");
    if (!existing) {
      saveBrand({
        id: catalogId("brand"),
        slug: brandSlug,
        name: trimmed,
        origin: "",
        note: "",
        logo: "",
        visible: true,
      });
    }
    saveCategory({
      ...category,
      brandSlugs: Array.from(new Set([...assignedBrandSlugs, brandSlug])),
    });
    setBrandName("");
  };

  const removeBrand = (brandSlug: string) => {
    saveCategory({
      ...category,
      brandSlugs: assignedBrandSlugs.filter((item) => item !== brandSlug),
    });
  };

  const commitRename = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const nextSlug = slugify(slug.trim() || trimmed) || category.slug;
    saveCategory({ ...category, name: trimmed, slug: nextSlug });
    setSlug(nextSlug);
    setEditing(false);
  };

  const addChild = () => {
    if (!childName.trim()) return;
    saveCategory({
      id: catalogId("cat"),
      slug: slugify(childName) || catalogId("cat"),
      name: childName.trim(),
      parentId: category.id,
      visible: true,
    });
    setChildName("");
    setAddingChild(false);
  };

  return (
    <div className={cn(depth > 0 && "ml-4 border-l-2 border-ink-100 pl-3 sm:ml-6")}>
      <div className="flex flex-wrap items-center gap-2 py-1">
        <span className={cn("rounded-md px-2 py-1 text-[10.5px] font-bold", LEVEL_STYLES[depth])}>
          {LEVEL_NAMES[depth]}
        </span>
        {editing ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (!slug || slug === slugify(category.name)) setSlug(slugify(event.target.value));
              }}
              onKeyDown={(event) => event.key === "Enter" && commitRename()}
              aria-label="Category name"
              className="field h-8 min-w-0 py-0 text-[12.5px]"
              autoFocus
            />
            <span className="flex items-center gap-1 text-[10.5px] text-ink-400">
              /<input
                value={slug}
                onChange={(event) => setSlug(slugify(event.target.value))}
                onKeyDown={(event) => event.key === "Enter" && commitRename()}
                aria-label="Category slug"
                className="field h-8 w-32 min-w-0 py-0 text-[11.5px]"
              />
            </span>
            <button
              type="button"
              onClick={commitRename}
              className="rounded-lg bg-brand-700 px-2.5 py-1.5 text-[11px] font-bold text-white"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setName(category.name);
                setSlug(category.slug);
                setEditing(false);
              }}
              aria-label="Cancel rename"
              className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100"
            >
              <X size={13} />
            </button>
          </div>
        ) : (
          <>
            <span className="text-[13px] font-bold text-ink-900">{category.name}</span>
            <span className="text-[10.5px] text-ink-400">
              /{category.slug} · {countLabel}
            </span>
            {!category.visible && (
              <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-ink-500">
                Hidden
              </span>
            )}
          </>
        )}
        <span className="ml-auto flex items-center gap-0.5">
          {!editing && (
            <>
              <span className="flex flex-col">
                <button
                  type="button"
                  aria-label={`Move ${category.name} up`}
                  disabled={!canMoveUp}
                  onClick={() => moveCategory(category.id, -1)}
                  className={cn(
                    "grid h-4 w-6 place-items-center rounded-md transition",
                    canMoveUp ? "text-ink-500 hover:bg-ink-100 hover:text-ink-900" : "cursor-default text-ink-200"
                  )}
                >
                  <ChevronUp size={12} />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${category.name} down`}
                  disabled={!canMoveDown}
                  onClick={() => moveCategory(category.id, 1)}
                  className={cn(
                    "grid h-4 w-6 place-items-center rounded-md transition",
                    canMoveDown ? "text-ink-500 hover:bg-ink-100 hover:text-ink-900" : "cursor-default text-ink-200"
                  )}
                >
                  <ChevronDown size={12} />
                </button>
              </span>
              <span className="mx-1 h-4 w-px bg-ink-100" />
              <button
                type="button"
                role="switch"
                aria-checked={category.visible}
                aria-label={`${category.visible ? "Hide" : "Show"} ${category.name}`}
                onClick={() => saveCategory({ ...category, visible: !category.visible })}
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-lg transition",
                  category.visible ? "text-brand-600 hover:bg-brand-50" : "text-ink-300 hover:bg-ink-100"
                )}
              >
                {category.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button
                type="button"
                aria-label={`Edit ${category.name}`}
                onClick={() => setEditing(true)}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
              >
                <Pencil size={13} />
              </button>
              {!maxDepth && (
                <button
                  type="button"
                  aria-label={`Add ${depth === 0 ? "sub" : "child"} category under ${category.name}`}
                  onClick={() => setAddingChild((value) => !value)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                >
                  <Plus size={14} />
                </button>
              )}
              <button
                type="button"
                aria-label={`Delete ${category.name}`}
                onClick={() => {
                  const totalDescendants = children.length;
                  const hint =
                    totalDescendants > 0
                      ? `Delete "${category.name}" and everything under it? Products stay saved and move to Uncategorised.`
                      : `Delete "${category.name}"? Products stay saved and move to Uncategorised.`;
                  if (window.confirm(hint)) deleteCategory(category.id);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={13} />
              </button>
            </>
          )}
        </span>
      </div>

      {addingChild && (
        <div className="mb-2 ml-4 flex items-center gap-1.5 sm:ml-6">
          <input
            value={childName}
            onChange={(event) => setChildName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && addChild()}
            placeholder={depth === 0 ? "New sub category name" : "New child category name"}
            aria-label="New sub category name"
            className="field h-8 min-w-0 flex-1 py-0 text-[12.5px] sm:max-w-[280px]"
            autoFocus
          />
          <button
            type="button"
            onClick={addChild}
            className="rounded-lg bg-brand-700 px-2.5 py-1.5 text-[11px] font-bold text-white"
          >
            Add
          </button>
        </div>
      )}

      {depth === 2 && (
        <div className="mb-1.5 ml-4 flex flex-wrap items-center gap-1 sm:ml-6">
          <span className="rounded-md bg-ink-100 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-ink-500">
            Brand
          </span>
          {displayBrandSlugs.map((brandSlug) => {
            const assigned = assignedBrandSlugs.includes(brandSlug);
            return (
              <span
                key={brandSlug}
                title={assigned ? undefined : "Added automatically by the products in this child category"}
                className="inline-flex items-center gap-0.5 rounded-md border border-ink-100 bg-white py-0.5 pl-2 pr-1 text-[10.5px] font-medium text-ink-600"
              >
                {brandLabel(brandSlug)}
                {assigned && (
                  <button
                    type="button"
                    aria-label={`Remove ${brandLabel(brandSlug)} from ${category.name}`}
                    onClick={() => removeBrand(brandSlug)}
                    className="grid h-4 w-4 place-items-center rounded text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <X size={10} />
                  </button>
                )}
              </span>
            );
          })}
          {displayBrandSlugs.length === 0 && <span className="text-[10.5px] text-ink-400">None yet</span>}
          <span className="inline-flex items-center gap-1">
            <input
              value={brandName}
              onChange={(event) => setBrandName(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && addBrand()}
              list={`brand-options-${category.id}`}
              placeholder="Add brand…"
              aria-label={`Add brand under ${category.name}`}
              className="field h-7 w-28 min-w-0 py-0 px-2 text-[10.5px]"
            />
            <datalist id={`brand-options-${category.id}`}>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.name} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={addBrand}
              className="rounded-md bg-brand-700 px-2 py-1 text-[10.5px] font-bold text-white transition hover:bg-brand-800"
            >
              Add
            </button>
          </span>
        </div>
      )}

      {children.map((child) => (
        <CategoryRow
          key={child.id}
          category={child}
          depth={depth + 1}
          mainSlug={mainSlug}
          subSlug={depth === 0 ? child.slug : subSlug}
        />
      ))}
    </div>
  );
}

export function CatalogCategoryManager() {
  const { mounted, categories, products, saveCategory } = useCatalog();
  const [query, setQuery] = useState("");
  const [newMain, setNewMain] = useState("");

  const mains = childCategories(categories, null);
  const subs = categories.filter((category) => mains.some((main) => main.id === category.parentId));
  const childCount = categories.length - mains.length - subs.length;
  const mainSlugs = new Set(mains.map((main) => main.slug));
  const mapped = products.filter((product) => mainSlugs.has(product.category)).length;
  const mappedBrands = new Set(
    products.filter((product) => mainSlugs.has(product.category)).map((product) => product.brand)
  ).size;
  const q = query.trim().toLowerCase();

  const filteredTree = (list: CatalogCategory[]): CatalogCategory[] =>
    list.filter((category) => {
      const children = filteredTree(childCategories(categories, category.id));
      return children.length > 0 || !q || category.name.toLowerCase().includes(q) || category.slug.includes(q);
    });

  const visibleMains = filteredTree(mains);

  const addMain = () => {
    if (!newMain.trim()) return;
    saveCategory({
      id: catalogId("cat"),
      slug: slugify(newMain) || catalogId("cat"),
      name: newMain.trim(),
      parentId: null,
      visible: true,
    });
    setNewMain("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Catalog</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Categories</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Four levels — Main → Sub → Child → Brand. This tree drives the header cascade menu in the same order; use the
            up/down arrows to set which category comes first. Add brands under any child category below, or let them
            come from the products assigned to it.
          </p>
        </div>
        <label className="relative block w-full max-w-xs">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search categories…"
            className="field h-9 w-full py-0 pl-9 text-[12.5px]"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {(
          [
            { label: "Main categories", value: mains.length, tone: "bg-brand-700 text-white" },
            { label: "Sub categories", value: subs.length, tone: "bg-brand-100 text-brand-800" },
            { label: "Child categories", value: childCount, tone: "bg-ink-100 text-ink-600" },
            { label: "Products mapped", value: mapped, tone: "bg-emerald-600 text-white" },
            { label: "Brands", value: mappedBrands, tone: "bg-brand-50 text-brand-700" },
          ] as { label: string; value: number; tone: string }[]
        ).map((item) => (
          <div key={item.label} className="rounded-xl border border-ink-100 bg-white px-3 py-2.5 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">{item.label}</p>
            <div className="mt-1 flex items-center gap-2">
              <span className={cn("rounded-md px-2 py-0.5 font-display text-[16px] font-extrabold", item.tone)}>
                {item.value}
              </span>
            </div>
          </div>
        ))}
      </div>

      <AdminCard title="Category tree" description={`${categories.length} categories across ${mains.length} main groups.`}>
        <div className="mb-4 flex items-center gap-2">
          <input
            value={newMain}
            onChange={(event) => setNewMain(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && addMain()}
            placeholder="New main category name"
            aria-label="New main category name"
            className="field h-9 min-w-0 flex-1 py-0 text-[12.5px] sm:max-w-[300px]"
          />
          <button
            type="button"
            onClick={addMain}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white transition hover:from-brand-800 hover:to-brand-700"
          >
            <Plus size={13} /> Add main category
          </button>
        </div>

        {!mounted ? (
          <div className="space-y-2">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-10 animate-pulse rounded-lg bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {visibleMains.map((main) => (
              <CategoryRow key={main.id} category={main} depth={0} mainSlug={main.slug} subSlug="" />
            ))}
            {visibleMains.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
                {query.trim() ? `No categories match “${query}”.` : "No categories yet — add a main category above."}
              </p>
            )}
          </div>
        )}

        <p className="mt-4 flex items-start gap-1.5 rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
          <Info size={12} className="mt-0.5 shrink-0" />
          Deleting a category removes its sub and child categories. Products keep their data and move to
          “Uncategorised” in the product list until you reassign them.
        </p>
      </AdminCard>
    </div>
  );
}
