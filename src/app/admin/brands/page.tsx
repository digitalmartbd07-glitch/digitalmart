import type { Metadata } from "next";
import { BrandsManager } from "@/components/admin/brands-manager";

export const metadata: Metadata = {
  title: "Brands",
};

export default function AdminBrandsPage() {
  return <BrandsManager />;
}
