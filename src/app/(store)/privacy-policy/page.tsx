import type { Metadata } from "next";
import { ManagedPageView } from "@/components/content/managed-page";

export const metadata: Metadata = {
  title: "প্রাইভেসি পলিসি",
  description: "আপনার ব্যক্তিগত তথ্য ডিজিটালমার্ট বিডি কীভাবে সংগ্রহ, ব্যবহার ও সুরক্ষিত রাখে।",
};

export default function PrivacyPolicyPage() {
  return (
    <ManagedPageView
      route="/privacy-policy"
      eyebrow="কাস্টমার কেয়ার"
      fallbackTitle="প্রাইভেসি পলিসি"
      fallbackDescription="আপনার তথ্য আমরা কী সংগ্রহ করি, কেন ব্যবহার করি এবং আপনার কী নিয়ন্ত্রণ আছে।"
      showUpdated
    />
  );
}
