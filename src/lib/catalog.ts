import { brands as seedBrands, categories, products } from "@/lib/data";
import type { Product } from "@/lib/types";

export type StockStatus = "in-stock" | "out-of-stock" | "coming-soon" | "pre-order" | "discontinued";

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  "in-stock": "In stock",
  "out-of-stock": "Out of stock",
  "coming-soon": "Coming soon",
  "pre-order": "Pre-order",
  discontinued: "Discontinued",
};

export type CatalogProduct = Product & {
  active: boolean;
  stockStatus: StockStatus;
  regularPrice: number;
  salePrice: number | null;
  rewardPoints: number;
  callForPrice: boolean;
  banner: { image: string; link: string; opacity?: number } | null;
  extraOffer?: { amount: number; label: string } | null;
  shortHtml: string;
  longHtml: string;
  adminSpecs: { id: string; name: string; value: string }[];
  subSlug: string;
  childSlug: string;
};

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
  parentId: string | null;
  visible: boolean;
  brandSlugs?: string[];
};

export type FilterAttribute = {
  id: string;
  name: string;
  description?: string;
  values: string[];
};

export type CatalogBrand = {
  id: string;
  slug: string;
  name: string;
  origin: string;
  note: string;
  logo: string;
  visible: boolean;
};

export type CatalogState = {
  products: CatalogProduct[];
  categories: CatalogCategory[];
  attributes: FilterAttribute[];
  brands: CatalogBrand[];
};

export const CATALOG_STORAGE_KEY = "dm_catalog_v1";

export const catalogId = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0980-\u09FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function seedCatalog(): CatalogState {
  const seededProducts: CatalogProduct[] = products.map((product) => ({
    ...product,
    active: true,
    stockStatus: product.stock > 0 ? "in-stock" : "out-of-stock",
    regularPrice: product.oldPrice ?? product.price,
    salePrice: product.oldPrice ? product.price : null,
    rewardPoints: Math.round(product.price / 1000),
    callForPrice: false,
    banner: null,
    extraOffer: null,
    shortHtml: "",
    longHtml: "",
    adminSpecs: product.specs.map((spec, index) => ({
      id: `${product.id}-spec-${index}`,
      name: spec.label,
      value: spec.value,
    })),
    subSlug: product.subcategory ?? "",
    childSlug: "",
  }));

  const seededCategories: CatalogCategory[] = categories.flatMap((category) => [
    { id: `cat-${category.slug}`, slug: category.slug, name: category.name, parentId: null, visible: true },
    ...category.subcategories.map((sub) => ({
      id: `cat-${category.slug}-${sub.slug}`,
      slug: sub.slug,
      name: sub.name,
      parentId: `cat-${category.slug}`,
      visible: true,
    })),
  ]);

  const attributeMap = new Map<string, Set<string>>();
  for (const product of products) {
    for (const spec of product.specs) {
      const values = attributeMap.get(spec.label) ?? new Set<string>();
      values.add(spec.value);
      attributeMap.set(spec.label, values);
    }
  }
  const seededAttributes: FilterAttribute[] = [...attributeMap.entries()]
    .slice(0, 24)
    .map(([name, values]) => ({ id: `attr-${slugify(name)}`, name, values: [...values].slice(0, 12) }));

  return {
    products: seededProducts,
    categories: seededCategories,
    attributes: seededAttributes,
    brands: seedBrands.map((brand) => ({
      id: `brand-${brand.slug}`,
      slug: brand.slug,
      name: brand.name,
      origin: brand.origin,
      note: brand.note,
      logo: "",
      visible: true,
    })),
  };
}

export function normalizeCatalog(state: CatalogState): CatalogState {
  const seeded = seedCatalog();
  return {
    ...state,
    attributes: Array.isArray(state.attributes) ? state.attributes : seeded.attributes,
    brands: Array.isArray(state.brands) && state.brands.length > 0 ? state.brands : seeded.brands,
  };
}

export function loadCatalog(): CatalogState {
  if (typeof window === "undefined") return seedCatalog();
  try {
    const raw = window.localStorage.getItem(CATALOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CatalogState;
      if (Array.isArray(parsed.products)) return normalizeCatalog(parsed);
    }
  } catch {
    /* corrupted storage — reseed */
  }
  const seeded = seedCatalog();
  window.localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

export function saveCatalog(state: CatalogState) {
  try {
    window.localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked */
  }
}

export function syncProductPricing<T extends CatalogProduct>(product: T): T {
  const price = product.salePrice ?? product.regularPrice;
  return {
    ...product,
    price,
    oldPrice: product.salePrice ? product.regularPrice : undefined,
    stock: product.stockStatus === "in-stock" ? Math.max(1, product.stock) : 0,
  };
}

export function categoryLevel(categories: CatalogCategory[], id: string | null): number {
  let level = 0;
  let current = categories.find((category) => category.id === id);
  while (current) {
    level += 1;
    current = categories.find((category) => category.id === current?.parentId);
  }
  return level;
}

export function childCategories(categories: CatalogCategory[], parentId: string | null) {
  return categories.filter((category) => category.parentId === parentId);
}
