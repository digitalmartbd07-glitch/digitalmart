import type { Metadata } from "next";
import { ManagedPageView } from "@/components/content/managed-page";

export const metadata: Metadata = {
  title: "ওয়ারেন্টি পলিসি",
  description: "ডিজিটালমার্ট বিডি-তে ওয়ারেন্টি কভারেজ, ক্লেইম প্রক্রিয়া ও সার্ভিসের নিয়ম।",
};

export default function WarrantyPolicyPage() {
  return (
    <ManagedPageView
      route="/warranty-policy"
      eyebrow="কাস্টমার কেয়ার"
      fallbackTitle="ওয়ারেন্টি পলিসি"
      fallbackDescription="কী কভারেজে আসে, কী আসে না এবং ক্লেইম কীভাবে প্রসেস হয়।"
      showUpdated
    />
  );
}
