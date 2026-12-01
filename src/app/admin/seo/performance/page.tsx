import type { Metadata } from "next";
import { SeoPerformanceDashboard } from "@/components/admin/seo-performance";

export const metadata: Metadata = {
  title: "SEO performance",
};

export default function SeoPerformancePage() {
  return <SeoPerformanceDashboard />;
}
