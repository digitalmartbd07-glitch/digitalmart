import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView, CatalogSkeleton } from "@/components/catalog/catalog-view";
import { brands, getBrand, productsInBrand } from "@/lib/data";

export function generateStaticParams() {
  return brands.map((brand) => ({ slug: brand.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const brand = getBrand(slug);
  if (!brand) return { title: "Brand not found" };
  return {
    title: `${brand.name} products in Bangladesh`,
    description: `${brand.name} laptops, desktops, components and accessories with official warranty at DigitalMart BD.`,
  };
}

export default function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <BrandCatalog params={params} />
    </Suspense>
  );
}

async function BrandCatalog({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = getBrand(slug);
  if (!brand) notFound();
  const count = productsInBrand(slug).length;

  return (
    <CatalogView
      scope={{ brand: brand.slug }}
      eyebrow={`${brand.origin} · Authorised channel`}
      title={`${brand.name} products`}
      description={`${brand.note} ${count} ${brand.name} products in stock with official warranty and nationwide delivery.`}
      breadcrumbs={[{ label: "Brands", href: "/products" }, { label: brand.name }]}
    />
  );
}
