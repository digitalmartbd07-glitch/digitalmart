"use client";

import { useSearchParams } from "next/navigation";
import { CatalogView } from "@/components/catalog/catalog-view";

export function SearchView() {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim();

  return (
    <CatalogView
      scope={{ query: query || undefined }}
      eyebrow="Search"
      title={query ? `Results for “${query}”` : "Search all products"}
      description={
        query
          ? "Matching products by name, brand, category or SKU. Refine the results with the filters on the left."
          : "Type a product name, brand or SKU in the search bar above to find what you need."
      }
      breadcrumbs={[{ label: "Search" }]}
    />
  );
}
