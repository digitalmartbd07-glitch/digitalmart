import type { Metadata } from "next";
import { HomepageBuilder } from "@/components/admin/content/homepage-builder";

export const metadata: Metadata = {
  title: "Homepage content",
};

export default function AdminHomepageContentPage() {
  return <HomepageBuilder />;
}
