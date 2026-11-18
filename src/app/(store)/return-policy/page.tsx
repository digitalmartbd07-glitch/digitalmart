import type { Metadata } from "next";
import { ManagedPageView } from "@/components/content/managed-page";

export const metadata: Metadata = {
  title: "রিটার্ন ও রিফান্ড পলিসি",
  description: "ডিজিটালমার্ট বিডি থেকে রিটার্ন, এক্সচেঞ্জ ও রিফান্ডের নিয়ম ও প্রক্রিয়া।",
};

export default function ReturnPolicyPage() {
  return (
    <ManagedPageView
      route="/return-policy"
      eyebrow="কাস্টমার কেয়ার"
      fallbackTitle="রিটার্ন ও রিফান্ড পলিসি"
      fallbackDescription="রিটার্ন, এক্সচেঞ্জ ও রিফান্ডের স্পষ্ট নিয়ম — কোনো লুকানো শর্ত নেই।"
      showUpdated
    />
  );
}
