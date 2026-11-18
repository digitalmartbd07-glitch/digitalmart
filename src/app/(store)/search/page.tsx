import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogSkeleton } from "@/components/catalog/catalog-view";
import { SearchView } from "@/components/catalog/search-view";

export const metadata: Metadata = {
  title: "Search products",
  description: "Search laptops, desktop PCs, monitors, components and gaming gear at DigitalMart BD.",
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <SearchView />
    </Suspense>
  );
}
