import type { Metadata } from "next";
import { FaqManager } from "@/components/admin/content/faq-manager";

export const metadata: Metadata = {
  title: "FAQ manager",
};

export default function AdminFaqPage() {
  return <FaqManager />;
}
