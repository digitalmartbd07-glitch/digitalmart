import type { Metadata } from "next";
import { OffersView } from "@/components/content/offers-view";

export const metadata: Metadata = {
  title: "Offers & coupons",
  description: "Current discounts, coupon codes and delivery offers at DigitalMart BD.",
};

export default function OffersPage() {
  return <OffersView />;
}
