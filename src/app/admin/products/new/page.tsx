import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/products/product-form";

export const metadata: Metadata = {
  title: "Add product",
};

export default function AdminNewProductPage() {
  return <ProductForm />;
}
