"use client";

import { useMemo } from "react";
import { CatalogView } from "./catalog-view";
import { useCatalog } from "@/components/catalog-provider";
import { childCategories } from "@/lib/catalog";
import { getCategory } from "@/lib/data";

const pretty = (slug: string) =>
  slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "All products";

export function CategoryPageClient({ slug }: { slug: string }) {
  const { mounted, categories } = useCatalog();
  const staticCategory = getCategory(slug);

  const node = mounted ? categories.find((category) => category.slug === slug) : undefined;

  const mainNode = useMemo(() => {
    if (!node) return null;
    if (!node.parentId) return node;
    const parent = categories.find((category) => category.id === node.parentId);
    if (!parent) return node;
    if (!parent.parentId) return parent;
    return categories.find((category) => category.id === parent.parentId) ?? parent;
  }, [node, categories]);

  const name = node?.name ?? staticCategory?.name ?? pretty(slug);
  const mainSlug = mainNode?.slug ?? staticCategory?.slug ?? slug;

  const subcategories = useMemo(() => {
    if (!mounted) return staticCategory?.subcategories ?? [];
    if (!mainNode) return [];
    return childCategories(categories, mainNode.id)
      .filter((sub) => sub.visible)
      .map((sub) => ({
        slug: sub.slug,
        name: sub.name,
        children: childCategories(categories, sub.id)
          .filter((child) => child.visible)
          .map((child) => ({ slug: child.slug, name: child.name })),
      }));
  }, [mounted, staticCategory, mainNode, categories]);

  return (
    <CatalogView
      scope={{ category: mainSlug }}
      eyebrow={staticCategory ? `${staticCategory.tagline} · ${name}` : `Browse ${name}`}
      title={name}
      description={
        staticCategory?.description ??
        `Everything in ${name} — genuine products with local warranty and nationwide delivery.`
      }
      breadcrumbs={[{ label: "All products", href: "/products" }, { label: name }]}
      gradient={staticCategory?.tint}
      subcategories={subcategories}
    />
  );
}
