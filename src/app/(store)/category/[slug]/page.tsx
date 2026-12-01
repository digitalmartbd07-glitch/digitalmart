import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogSkeleton } from "@/components/catalog/catalog-view";
import { CategoryPageClient } from "@/components/catalog/category-page-client";
import { categories, getCategory } from "@/lib/data";

const pretty = (slug: string) =>
  slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "All products";

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  return {
    title: `${category?.name ?? pretty(slug)} — prices in Bangladesh`,
    description:
      category?.description ?? `Shop ${pretty(slug)} in Bangladesh with genuine warranty and nationwide delivery.`,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CategoryPageClient slug={slug} />
    </Suspense>
  );
}
