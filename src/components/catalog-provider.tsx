"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  loadCatalog,
  saveCatalog,
  slugify,
  syncProductPricing,
  catalogId,
  type CatalogCategory,
  type CatalogProduct,
  type CatalogState,
  type CatalogBrand,
  type FilterAttribute,
} from "@/lib/catalog";
import { seedCatalog } from "@/lib/catalog";
import { apiFetch } from "@/lib/api-client";

type CatalogValue = {
  mounted: boolean;
  products: CatalogProduct[];
  categories: CatalogCategory[];
  attributes: FilterAttribute[];
  brands: CatalogBrand[];
  getProduct: (slug: string) => CatalogProduct | undefined;
  saveProduct: (product: CatalogProduct) => void;
  duplicateProduct: (id: string) => CatalogProduct | null;
  deleteProduct: (id: string) => void;
  saveCategory: (category: CatalogCategory) => void;
  deleteCategory: (id: string) => void;
  moveCategory: (id: string, direction: -1 | 1) => void;
  saveAttribute: (attribute: FilterAttribute) => void;
  moveAttribute: (id: string, direction: -1 | 1) => void;
  deleteAttribute: (id: string) => void;
  saveBrand: (brand: CatalogBrand) => void;
  deleteBrand: (id: string) => void;
  resetCatalog: () => void;
};

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({
  children,
  initialCategories,
}: {
  children: ReactNode;
  initialCategories?: CatalogCategory[];
}) {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<CatalogState>(() => {
    const seed = seedCatalog();
    return initialCategories && initialCategories.length > 0 ? { ...seed, categories: initialCategories } : seed;
  });
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch<{ catalog: CatalogState }>("/api/catalog")
      .then((body) => {
        if (!alive) return;
        setState(body.catalog);
        saveCatalog(body.catalog);
      })
      .catch(() => {
        if (alive) setState(loadCatalog());
      })
      .finally(() => {
        if (alive) setMounted(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const persist = useCallback((next: CatalogState) => {
    saveCatalog(next);
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      void apiFetch("/api/catalog", {
        method: "PUT",
        body: JSON.stringify({ catalog: next }),
      }).catch(() => {
        /* cache in localStorage keeps the change; it syncs on the next successful save */
      });
    }, 400);
  }, []);

  const mutate = useCallback(
    (updater: (previous: CatalogState) => CatalogState) => {
      setState((previous) => {
        const next = updater(previous);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const getProduct = useCallback(
    (slug: string) => state.products.find((product) => product.slug === slug),
    [state.products]
  );

  const saveProduct = useCallback(
    (product: CatalogProduct) => {
      const synced = syncProductPricing({ ...product, slug: product.slug || slugify(product.name) });
      mutate((previous) => {
        const exists = previous.products.some((item) => item.id === synced.id);
        return {
          ...previous,
          products: exists
            ? previous.products.map((item) => (item.id === synced.id ? synced : item))
            : [...previous.products, synced],
        };
      });
    },
    [mutate]
  );

  const duplicateProduct = useCallback(
    (id: string) => {
      const source = state.products.find((product) => product.id === id);
      if (!source) return null;
      const copy: CatalogProduct = syncProductPricing({
        ...source,
        id: catalogId("prod"),
        name: `${source.name} (Copy)`,
        slug: slugify(`${source.name}-copy-${Date.now().toString(36).slice(-4)}`),
        sku: `DM-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      });
      mutate((previous) => ({ ...previous, products: [...previous.products, copy] }));
      return copy;
    },
    [mutate, state.products]
  );

  const deleteProduct = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, products: previous.products.filter((p) => p.id !== id) })),
    [mutate]
  );

  const saveCategory = useCallback(
    (category: CatalogCategory) => {
      mutate((previous) => {
        const exists = previous.categories.some((item) => item.id === category.id);
        return {
          ...previous,
          categories: exists
            ? previous.categories.map((item) => (item.id === category.id ? category : item))
            : [...previous.categories, category],
        };
      });
    },
    [mutate]
  );

  const deleteCategory = useCallback(
    (id: string) =>
      mutate((previous) => {
        const doomed = new Set([id]);
        let grew = true;
        while (grew) {
          grew = false;
          for (const category of previous.categories) {
            if (category.parentId && doomed.has(category.parentId) && !doomed.has(category.id)) {
              doomed.add(category.id);
              grew = true;
            }
          }
        }
        return { ...previous, categories: previous.categories.filter((category) => !doomed.has(category.id)) };
      }),
    [mutate]
  );

  const moveCategory = useCallback(
    (id: string, direction: -1 | 1) => {
      mutate((previous) => {
        const category = previous.categories.find((item) => item.id === id);
        if (!category) return previous;
        const siblings = previous.categories.filter((item) => item.parentId === category.parentId);
        const from = siblings.findIndex((item) => item.id === id);
        const to = from + direction;
        if (to < 0 || to >= siblings.length) return previous;
        const categories = [...previous.categories];
        const fromIndex = categories.findIndex((item) => item.id === id);
        const toIndex = categories.findIndex((item) => item.id === siblings[to].id);
        [categories[fromIndex], categories[toIndex]] = [categories[toIndex], categories[fromIndex]];
        return { ...previous, categories };
      });
    },
    [mutate]
  );

  const saveAttribute = useCallback(
    (attribute: FilterAttribute) => {
      mutate((previous) => {
        const exists = previous.attributes.some((item) => item.id === attribute.id);
        return {
          ...previous,
          attributes: exists
            ? previous.attributes.map((item) => (item.id === attribute.id ? attribute : item))
            : [...previous.attributes, attribute],
        };
      });
    },
    [mutate]
  );

  const moveAttribute = useCallback(
    (id: string, direction: -1 | 1) => {
      mutate((previous) => {
        const from = previous.attributes.findIndex((item) => item.id === id);
        const to = from + direction;
        if (from < 0 || to < 0 || to >= previous.attributes.length) return previous;
        const attributes = [...previous.attributes];
        [attributes[from], attributes[to]] = [attributes[to], attributes[from]];
        return { ...previous, attributes };
      });
    },
    [mutate]
  );

  const deleteAttribute = useCallback(
    (id: string) =>
      mutate((previous) => ({ ...previous, attributes: previous.attributes.filter((item) => item.id !== id) })),
    [mutate]
  );

  const saveBrand = useCallback(
    (brand: CatalogBrand) => {
      mutate((previous) => {
        const exists = previous.brands.some((item) => item.id === brand.id);
        return {
          ...previous,
          brands: exists
            ? previous.brands.map((item) => (item.id === brand.id ? brand : item))
            : [...previous.brands, brand],
        };
      });
    },
    [mutate]
  );

  const deleteBrand = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, brands: previous.brands.filter((item) => item.id !== id) })),
    [mutate]
  );

  const resetCatalog = useCallback(() => {
    const seeded = seedCatalog();
    setState(seeded);
    persist(seeded);
  }, [persist]);

  const value = useMemo<CatalogValue>(
    () => ({
      mounted,
      products: state.products,
      categories: state.categories,
      attributes: state.attributes,
      brands: state.brands,
      getProduct,
      saveProduct,
      duplicateProduct,
      deleteProduct,
      saveCategory,
      deleteCategory,
      moveCategory,
      saveAttribute,
      moveAttribute,
      deleteAttribute,
      saveBrand,
      deleteBrand,
      resetCatalog,
    }),
    [
      mounted,
      state,
      getProduct,
      saveProduct,
      duplicateProduct,
      deleteProduct,
      saveCategory,
      deleteCategory,
      moveCategory,
      saveAttribute,
      moveAttribute,
      deleteAttribute,
      saveBrand,
      deleteBrand,
      resetCatalog,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error("useCatalog must be used inside CatalogProvider");
  return context;
}
