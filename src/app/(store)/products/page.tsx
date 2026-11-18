import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView, CatalogSkeleton } from "@/components/catalog/catalog-view";

export const metadata: Metadata = {
  title: "All products",
  description:
    "Browse every laptop, desktop PC, monitor, component, gaming peripheral and accessory available at DigitalMart BD.",
};

export default function ProductsPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogView
        scope={{}}
        eyebrow="Full catalogue"
        title="All products"
        description="Every product we stock, with filters for brand, price, rating and availability."
        breadcrumbs={[{ label: "All products" }]}
      />
    </Suspense>
  );
}
