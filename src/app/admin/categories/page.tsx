import type { Metadata } from "next";
import { CatalogCategoryManager } from "@/components/admin/catalog-category-manager";

export const metadata: Metadata = {
  title: "Categories",
};

export default function AdminCategoriesPage() {
  return <CatalogCategoryManager />;
}
