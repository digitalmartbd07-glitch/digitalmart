"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  loadCatalog,
  saveCatalog,
  slugify,
  syncProductPricing,
  catalogId,
  type CatalogCategory,
  type CatalogProduct,
  type CatalogState,
  type FilterAttribute,
} from "@/lib/catalog";
import { seedCatalog } from "@/lib/catalog";

type CatalogValue = {
  mounted: boolean;
  products: CatalogProduct[];
  categories: CatalogCategory[];
  attributes: FilterAttribute[];
  getProduct: (slug: string) => CatalogProduct | undefined;
  saveProduct: (product: CatalogProduct) => void;
  duplicateProduct: (id: string) => CatalogProduct | null;
  deleteProduct: (id: string) => void;
  saveCategory: (category: CatalogCategory) => void;
  deleteCategory: (id: string) => void;
  saveAttribute: (attribute: FilterAttribute) => void;
  deleteAttribute: (id: string) => void;
  resetCatalog: () => void;
};

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<CatalogState>(() => seedCatalog());

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- catalog lives in browser localStorage, load after hydration
    setState(loadCatalog());
    setMounted(true);
  }, []);

  const mutate = useCallback((updater: (previous: CatalogState) => CatalogState) => {
    setState((previous) => {
      const next = updater(previous);
      saveCatalog(next);
      return next;
    });
  }, []);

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

  const deleteAttribute = useCallback(
    (id: string) =>
      mutate((previous) => ({ ...previous, attributes: previous.attributes.filter((item) => item.id !== id) })),
    [mutate]
  );

  const resetCatalog = useCallback(() => {
    setState(seedCatalog());
    saveCatalog(seedCatalog());
  }, []);

  const value = useMemo<CatalogValue>(
    () => ({
      mounted,
      products: state.products,
      categories: state.categories,
      attributes: state.attributes,
      getProduct,
      saveProduct,
      duplicateProduct,
      deleteProduct,
      saveCategory,
      deleteCategory,
      saveAttribute,
      deleteAttribute,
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
      saveAttribute,
      deleteAttribute,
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
