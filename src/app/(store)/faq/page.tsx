import type { Metadata } from "next";
import { FaqView } from "@/components/content/faq-view";

export const metadata: Metadata = {
  title: "সাধারণ জিজ্ঞাসা ও ডেলিভারি তথ্য",
  description:
    "DigitalMart BD-তে অর্ডার, ডেলিভারি চার্জ, পেমেন্ট, ওয়ারেন্টি ও রিটার্ন সম্পর্কে প্রশ্নের উত্তর।",
};

export default function FaqPage() {
  return <FaqView />;
}
