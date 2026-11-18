import type { Metadata } from "next";
import { FilterAttributeManager } from "@/components/admin/filter-attribute-manager";

export const metadata: Metadata = {
  title: "Filter attributes",
};

export default function AdminFilterAttributesPage() {
  return <FilterAttributeManager />;
}
