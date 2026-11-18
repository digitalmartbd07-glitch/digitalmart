import type { Metadata } from "next";
import { OffersManager } from "@/components/admin/content/offers-manager";

export const metadata: Metadata = {
  title: "Offers",
};

export default function AdminOffersPage() {
  return <OffersManager />;
}
