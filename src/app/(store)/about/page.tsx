import type { Metadata } from "next";
import { ManagedPageView } from "@/components/content/managed-page";
import { TeamSection } from "@/components/content/team-section";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে",
  description:
    "ডিজিটালমার্ট বিডি — ঢাকাভিত্তিক প্রযুক্তি রিটেইলার। অরিজিনাল ল্যাপটপ, ডেস্কটপ, কম্পোনেন্ট ও গেমিং গিয়ার, সারাদেশে ডেলিভারি এবং লোকাল ওয়ারেন্টি সাপোর্ট।",
};

export default function AboutPage() {
  return (
    <ManagedPageView
      route="/about"
      eyebrow="আমাদের গল্প"
      fallbackTitle="আমাদের সম্পর্কে"
      fallbackDescription="ডিজিটালমার্ট বিডি সম্পর্কে জানুন — আমরা কী করি, কীভাবে কাজ করি এবং কেন আমাদের উপর ভরসা করতে পারেন।"
    >
      <TeamSection />
    </ManagedPageView>
  );
}
