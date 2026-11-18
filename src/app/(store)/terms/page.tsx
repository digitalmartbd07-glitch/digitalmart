import type { Metadata } from "next";
import { ManagedPageView } from "@/components/content/managed-page";

export const metadata: Metadata = {
  title: "শর্তাবলি",
  description: "ডিজিটালমার্ট বিডি থেকে ব্রাউজ, অর্ডার ও ডেলিভারিতে প্রযোজ্য শর্তাবলি।",
};

export default function TermsPage() {
  return (
    <ManagedPageView
      route="/terms"
      eyebrow="কাস্টমার কেয়ার"
      fallbackTitle="শর্তাবলি"
      fallbackDescription="ডিজিটালমার্ট বিডি থেকে কেনাকাটা, অর্ডার ও ডেলিভারিতে যেসব শর্ত প্রযোজ্য।"
      showUpdated
    />
  );
}
