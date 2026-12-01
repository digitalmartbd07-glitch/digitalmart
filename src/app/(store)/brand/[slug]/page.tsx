import { Suspense, cache } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView, CatalogSkeleton } from "@/components/catalog/catalog-view";
import { getCatalogState } from "@/lib/server/catalog-store";
import { brands as seedBrands, getBrand as getSeedBrand, productsInBrand } from "@/lib/data";

export function generateStaticParams() {
  return seedBrands.map((brand) => ({ slug: brand.slug }));
}

const resolveBrand = cache(async (slug: string) => {
  await connection();
  try {
    const catalog = await getCatalogState();
    const brand = catalog.brands.find((item) => item.slug === slug);
    if (!brand || !brand.visible) return null;
    const count = catalog.products.filter((product) => product.active && product.brand === slug).length;
    return { name: brand.name, origin: brand.origin, note: brand.note, count };
  } catch {
    /* database unreachable — fall back to the bundled brand list */
  }
  const seeded = getSeedBrand(slug);
  if (!seeded) return null;
  return { name: seeded.name, origin: seeded.origin, note: seeded.note, count: productsInBrand(slug).length };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const brand = await resolveBrand(slug);
  if (!brand) return { title: "Brand not found" };
  return {
    title: `${brand.name} products in Bangladesh`,
    description: `${brand.name} laptops, desktops, components and accessories with official warranty at DigitalMart BD.`,
    alternates: { canonical: `/brand/${slug}` },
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
  const brand = await resolveBrand(slug);
  if (!brand) notFound();

  return (
    <CatalogView
      scope={{ brand: slug }}
      eyebrow={`${brand.origin} · Authorised channel`}
      title={`${brand.name} products`}
      description={`${brand.note} ${brand.count} ${brand.name} products in stock with official warranty and nationwide delivery.`}
      breadcrumbs={[{ label: "Brands", href: "/products" }, { label: brand.name }]}
    />
  );
}
