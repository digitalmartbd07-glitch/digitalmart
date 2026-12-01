import type { Metadata } from "next";
import { SeoEditor } from "@/components/admin/seo-editor";

export const metadata: Metadata = {
  title: "SEO & search",
};

export default function SeoPage() {
  return <SeoEditor />;
}
