import type { Metadata } from "next";
import { Suspense, cache } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Gift, Star } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductBanner } from "@/components/product/product-banner";
import { ProductPurchase } from "@/components/product/product-purchase";
import { ProductTabs } from "@/components/product/product-tabs";
import { ProductSection } from "@/components/home/product-section";
import { getCatalogState } from "@/lib/server/catalog-store";
import { getSiteSettingsState } from "@/lib/server/content-store";
import { getPointSettings } from "@/lib/server/point-store";
import { defaultProductPageSettings } from "@/lib/site-settings";
import type { CatalogProduct } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";
import {
  brandName,
  categoryName,
  formatBDT,
  getProduct,
  products,
  relatedProducts,
} from "@/lib/data";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

type ResolvedProduct = {
  product: Product;
  related: Product[];
  brandLabel: string;
  categoryLabel: string;
  richHtml: string;
  adminSpecs: { name: string; value: string }[];
};

const resolveProduct = cache(async (slug: string): Promise<ResolvedProduct | null> => {
  await connection();
  try {
    const catalog = await getCatalogState();
    const product = catalog.products.find((item) => item.slug === slug && item.active);
    if (!product) return null;
    const brand = catalog.brands.find((item) => item.slug === product.brand);
    const category = catalog.categories.find((item) => item.slug === product.category);
    return {
      product,
      related: catalog.products
        .filter((item) => item.active && item.slug !== slug && item.category === product.category)
        .slice(0, 4),
      brandLabel: brand?.name || product.brand,
      categoryLabel: category?.name || product.category,
      richHtml: [product.shortHtml, product.longHtml].filter(Boolean).join(""),
      adminSpecs: product.adminSpecs.map((spec) => ({ name: spec.name, value: spec.value })),
    };
  } catch {
    const product = getProduct(slug);
    if (!product) return null;
    return {
      product,
      related: relatedProducts(product, 4),
      brandLabel: brandName(product.brand),
      categoryLabel: categoryName(product.category),
      richHtml: "",
      adminSpecs: [],
    };
  }
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveProduct(slug);
  if (!resolved) return { title: "Product not found" };
  const { product } = resolved;
  const rawImage = product.images[0] || "/images/brand/og-cover.png";
  const image = /^https?:\/\//i.test(rawImage) ? rawImage : `https://digitalmartbd.com${rawImage}`;
  const description = `${product.short} ${product.warranty}. Buy genuine ${product.name} at ${formatBDT(
    product.price
  )} in Bangladesh with cash on delivery.`;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      url: `/product/${product.slug}`,
      images: [{ url: image, alt: product.name }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images: [image],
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
  const resolved = await resolveProduct(slug);
  if (!resolved) notFound();
  const { product, related, brandLabel, categoryLabel, richHtml, adminSpecs } = resolved;
  const site = await getSiteSettingsState().catch(() => null);
  const pageSettings = site?.productPage ?? defaultProductPageSettings;
  const pointSettings = await getPointSettings().catch(() => null);
  const catalogProduct = product as Product & Partial<CatalogProduct>;
  const extraOffer = catalogProduct.extraOffer ?? null;
  const rewardPoints = catalogProduct.rewardPoints ?? 0;
  const productBanner = catalogProduct.banner ?? null;
  const globalBanner = site?.identity.banner ?? null;
  const banner = pageSettings.banner
    ? productBanner?.image
      ? productBanner
      : globalBanner?.enabled && globalBanner.image
        ? { image: globalBanner.image, link: globalBanner.link, opacity: globalBanner.opacity }
        : null
    : null;

  const overviewSpecs =
    adminSpecs.length > 0 ? adminSpecs : product.specs.map((spec) => ({ name: spec.label, value: spec.value }));
  const taka = (value: number) => `৳ ${value.toLocaleString("en-US")}`;
  const tkAmount = (value: number) => `Tk ${value.toLocaleString("en-US")}`;
  const rewardWorth = Math.round(rewardPoints * (pointSettings?.pointValueTk ?? 0.75));
  const hasOffer = Boolean(product.oldPrice) || Boolean(extraOffer && extraOffer.amount > 0);

  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: [`https://digitalmartbd.com${product.images[0]}`],
    description: product.description.join(" "),
    sku: product.sku,
    brand: { "@type": "Brand", name: brandLabel },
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

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://digitalmartbd.com/" },
      { "@type": "ListItem", position: 2, name: "All products", item: "https://digitalmartbd.com/products" },
      { "@type": "ListItem", position: 3, name: categoryLabel, item: `https://digitalmartbd.com/category/${product.category}` },
      { "@type": "ListItem", position: 4, name: product.name, item: `https://digitalmartbd.com/product/${product.slug}` },
    ],
  };

  return (
    <div className="container-page py-4 lg:py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <Breadcrumbs
        items={[
          { label: "All products", href: "/products" },
          { label: categoryLabel, href: `/category/${product.category}` },
          { label: product.name },
        ]}
      />

      <div className="mt-4 rounded-[6px] bg-white p-[18px] sm:p-5 lg:p-6">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1.5fr] lg:items-start">
          <div className={cn("min-w-0", pageSettings.stickyGallery && "lg:sticky lg:top-24")}>
            {pageSettings.gallery && <ProductGallery product={product} />}
            {banner && <ProductBanner image={banner.image} link={banner.link} opacity={banner.opacity} />}
          </div>

          <div className="min-w-0">
            <h1 className="text-[16px] font-bold leading-[1.4] text-[#081621] sm:text-[17px] lg:text-[18px]">
              {product.name}
            </h1>

            <div className="mb-[15px] mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-[#666]">
              <span className="flex items-center gap-0.5 text-[#ffc107]">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    size={13}
                    className={index < Math.round(product.rating) ? "fill-[#ffc107]" : "text-[#e0e0e0]"}
                  />
                ))}
              </span>
              <span className="ml-1 font-semibold text-[#081621]">{product.rating.toFixed(1)}</span>
              <a href="#product-tabs" className="ml-1 text-[12px] font-normal text-[#666] hover:text-[#ef4a23]">
                ({product.reviewCount} reviews)
              </a>
            </div>

            <div className="mb-5 rounded-[6px] border-l-4 border-[#ef4a23] bg-[#f2f4f8] p-[18px]">
              <p className="text-[12px] font-semibold uppercase text-[#555]">{hasOffer ? "Special Price" : "Price"}</p>
              <p className="my-1 text-[28px] font-bold leading-tight text-[#ef4a23]">{taka(product.price)}</p>
              {extraOffer && extraOffer.amount > 0 && (
                <p className="mb-2 text-[13px] font-semibold text-[#7b1fa2]">
                  Save Extra {tkAmount(extraOffer.amount)} on {extraOffer.label || "various offer"}
                </p>
              )}
              {product.oldPrice && (
                <p className="text-[13px] text-[#666]">
                  Regular Price: <span className="text-[#999] line-through">{tkAmount(product.oldPrice)}</span>
                </p>
              )}
              {rewardPoints > 0 && (
                <div className="mt-2.5 inline-flex flex-wrap items-center gap-[7px] rounded-[6px] border border-[#bfe8cd] bg-[#eaf7ee] px-[11px] py-[6px] text-[12.5px] font-semibold text-[#1f8a3b]">
                  <Gift size={11} /> Earn <strong>{rewardPoints}</strong> Reward Points on this product
                  {rewardWorth > 0 && <span className="text-[11.5px] font-semibold text-[#4b7a5a]">(≈ ৳{rewardWorth})</span>}
                </div>
              )}
            </div>

            {pageSettings.quickOverview && overviewSpecs.length > 0 && (
              <div className="mb-5 border-t border-[#eee] pt-[15px] text-[13px] text-[#444]">
                <p className="text-[14px] font-bold text-[#333]">Quick Overview</p>
                <ul className="mt-1.5 list-disc space-y-[5px] pl-[18px]">
                  {overviewSpecs.slice(0, 6).map((spec) => (
                    <li key={`${spec.name}-${spec.value}`}>
                      {spec.name}: {spec.value}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <ProductPurchase
              product={product}
              showTrust={pageSettings.trustStrip}
              showSellerNote={pageSettings.sellerNote}
            />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <ProductTabs
          product={product}
          richHtml={richHtml}
          adminSpecs={adminSpecs}
          shortSpecsTab={pageSettings.shortSpecsTab}
          questionsTab={pageSettings.questionsTab}
          reviewsTab={pageSettings.reviewsTab}
        />
      </div>

      {pageSettings.related && (
        <ProductSection
          className="mt-7"
          eyebrow="You may also like"
          title="Related products"
          href={`/category/${product.category}`}
          linkLabel={`More ${categoryLabel.toLowerCase()}`}
          products={related}
        />
      )}
    </div>
  );
}
