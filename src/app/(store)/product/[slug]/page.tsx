import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Share2 } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductBanner } from "@/components/product/product-banner";
import { ProductPurchase } from "@/components/product/product-purchase";
import { ProductTabs } from "@/components/product/product-tabs";
import { FrequentlyBought } from "@/components/product/frequently-bought";
import { ProductSection } from "@/components/home/product-section";
import { Rating } from "@/components/ui/rating";
import {
  brandName,
  categoryName,
  discountPercent,
  formatBDT,
  frequentlyBought,
  getProduct,
  products,
  relatedProducts,
} from "@/lib/data";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: `${product.short} ${product.warranty}. Buy genuine ${product.name} at ${formatBDT(
      product.price
    )} in Bangladesh with cash on delivery.`,
    openGraph: {
      title: product.name,
      description: product.short,
      images: [product.images[0]],
    },
  };
}

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-page animate-pulse py-4 lg:py-6">
      <div className="h-3 w-52 rounded bg-ink-100" />
      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="aspect-square rounded-2xl border border-ink-100 bg-white" />
        <div className="space-y-3">
          <div className="h-3 w-32 rounded bg-ink-100" />
          <div className="h-8 w-4/5 rounded bg-ink-100" />
          <div className="h-4 w-40 rounded bg-ink-100" />
          <div className="h-24 rounded-2xl border border-ink-100 bg-white" />
          <div className="h-12 rounded-xl bg-ink-100" />
          <div className="h-12 w-2/3 rounded-xl bg-ink-100" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetails({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const discount = discountPercent(product);
  const related = relatedProducts(product, 4);
  const extras = frequentlyBought(product);

  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: [`https://digitalmartbd.com${product.images[0]}`],
    description: product.description.join(" "),
    sku: product.sku,
    brand: { "@type": "Brand", name: brandName(product.brand) },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviewCount,
    },
    offers: {
      "@type": "Offer",
      url: `https://digitalmartbd.com/product/${product.slug}`,
      priceCurrency: "BDT",
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "DigitalMart BD" },
    },
  };

  return (
    <div className="container-page py-4 lg:py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <Breadcrumbs
        items={[
          { label: "All products", href: "/products" },
          { label: categoryName(product.category), href: `/category/${product.category}` },
          { label: product.name },
        ]}
      />

      <div className="mt-3 grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="min-w-0">
          <ProductGallery product={product} />
          <ProductBanner slug={product.slug} />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider">
              <Link href={`/brand/${product.brand}`} className="text-brand-700 hover:underline">
                {brandName(product.brand)}
              </Link>
              <span className="text-ink-300">•</span>
              <Link href={`/category/${product.category}`} className="text-ink-400 hover:text-brand-600">
                {categoryName(product.category)}
              </Link>
            </div>
            <span className="text-[10.5px] text-ink-400">
              SKU: <span className="font-semibold text-ink-600">{product.sku}</span>
            </span>
          </div>

          <h1 className="mt-1.5 font-display text-[23px] font-extrabold leading-tight tracking-tight text-ink-900 sm:text-[28px]">
            {product.name}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Rating value={product.rating} count={product.reviewCount} size={14} />
            <span className="h-3 w-px bg-ink-200" />
            <span className="text-[11px] font-semibold text-emerald-600">{product.sold}+ sold</span>
            <span className="h-3 w-px bg-ink-200" />
            <button className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-400 hover:text-brand-600">
              <Share2 size={12} /> Share
            </button>
          </div>

          <div className="mt-3 rounded-2xl border border-ink-100 bg-white p-4">
            <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
              <span className="font-display text-[32px] font-extrabold leading-none text-ink-900">
                {formatBDT(product.price)}
              </span>
              {product.oldPrice && (
                <>
                  <span className="text-[13px] font-medium text-ink-400 line-through">{formatBDT(product.oldPrice)}</span>
                  <span className="rounded-md bg-red-50 px-2 py-1 text-[10.5px] font-bold text-deal-500">
                    Save {formatBDT(product.oldPrice - product.price)} ({discount}%)
                  </span>
                </>
              )}
            </div>
            <p className="mt-1.5 text-[10.5px] text-ink-400">
              Price includes VAT · Official warranty included
            </p>

            <p className="mt-3 text-[12.5px] leading-relaxed text-ink-600">{product.short}</p>

            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {product.highlights.slice(0, 4).map((highlight) => (
                <li key={highlight} className="flex items-start gap-1.5 text-[11.5px] text-ink-600">
                  <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-500" />
                  {highlight}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4">
            <ProductPurchase product={product} />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <ProductTabs product={product} />
      </div>

      <div className="mt-5">
        <FrequentlyBought product={product} extras={extras} />
      </div>

      <ProductSection
        className="mt-7"
        eyebrow="You may also like"
        title="Related products"
        href={`/category/${product.category}`}
        linkLabel={`More ${categoryName(product.category).toLowerCase()}`}
        products={related}
      />
    </div>
  );
}
