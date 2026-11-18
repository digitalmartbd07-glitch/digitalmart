import type { Metadata } from "next";
import { PagesManager } from "@/components/admin/content/pages-manager";

export const metadata: Metadata = {
  title: "Pages",
};

export default function AdminPagesPage() {
  return <PagesManager />;
}
