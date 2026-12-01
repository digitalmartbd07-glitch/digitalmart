import type { Metadata } from "next";
import Image from "next/image";
import { Download, ExternalLink } from "lucide-react";
import { ManagedPageView } from "@/components/content/managed-page";

export const metadata: Metadata = {
  title: "ওয়ারেন্টি পলিসি",
  description: "ডিজিটালমার্ট বিডি-তে ওয়ারেন্টি কভারেজ, ক্লেইম প্রক্রিয়া ও সার্ভিসের নিয়ম।",
};

const BCS_PDF = "/documents/bcs-warranty-policy.pdf";

function BcsWarrantySection() {
  return (
    <section aria-labelledby="bcs-warranty" className="surface overflow-hidden">
      <div className="grid md:grid-cols-[230px_1fr]">
        <div className="flex items-center justify-center border-b border-ink-100 bg-brand-50/50 p-5 md:border-b-0 md:border-r">
          <Image
            src="/images/brand/bcs-warranty-cover.png"
            alt="BCS — Bangladesh Computer Samity ওয়ারেন্টি পলিসি নোটিশ"
            width={380}
            height={537}
            className="h-auto w-[170px] rounded-xl shadow-[0_12px_30px_-18px_rgba(11,18,36,0.55)] md:w-full"
          />
        </div>
        <div className="p-6 sm:p-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">
            BCS · Bangladesh Computer Samity
          </p>
          <h2
            id="bcs-warranty"
            className="mt-2 font-display text-[23px] font-extrabold leading-tight tracking-tight text-ink-900 sm:text-[27px]"
          >
            বাংলাদেশ কম্পিউটার সমিতির ওয়ারেন্টি পলিসি
          </h2>
          <p className="mt-2.5 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            বিসিএস (BCS) সদস্য প্রতিষ্ঠান থেকে কেনা পণ্যে ন্যায্য মূল্য ও ওয়ারেন্টি সেবা নিশ্চিত করতে বাংলাদেশ
            কম্পিউটার সমিতির অফিসিয়াল ওয়ারেন্টি নীতিমালা। পুরো নোটিশটি ব্রাউজারে দেখুন বা ডাউনলোড করে সংরক্ষণ
            করুন।
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <a href={BCS_PDF} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              <ExternalLink size={15} /> View PDF
            </a>
            <a href={BCS_PDF} download className="btn border border-ink-200 bg-white text-ink-700 hover:border-brand-300">
              <Download size={15} /> Download PDF
            </a>
          </div>
          <p className="mt-3 text-[10.5px] text-ink-400">PDF · প্রায় ৭ MB · অফিসিয়াল BCS নোটিশ কপি</p>
        </div>
      </div>
    </section>
  );
}

export default function WarrantyPolicyPage() {
  return (
    <ManagedPageView
      route="/warranty-policy"
      eyebrow="কাস্টমার কেয়ার"
      fallbackTitle="ওয়ারেন্টি পলিসি"
      fallbackDescription="কী কভারেজে আসে, কী আসে না এবং ক্লেইম কীভাবে প্রসেস হয়।"
      showUpdated
    >
      <BcsWarrantySection />
    </ManagedPageView>
  );
}
