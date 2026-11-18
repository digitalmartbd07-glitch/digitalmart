"use client";

import Link from "next/link";
import { ChevronDown, Headphones, MessageCircle, Truck } from "lucide-react";
import { useMemo } from "react";
import { ManagedPageView } from "@/components/content/managed-page";
import { useContent } from "@/components/content-provider";
import { brand } from "@/lib/brand";

export function FaqView() {
  const { faqs } = useContent();

  const groups = useMemo(() => {
    const map = new Map<string, { category: string; items: { id: string; question: string; answer: string }[] }>();
    for (const faq of faqs) {
      if (!faq.published) continue;
      const category = faq.category.trim() || "General";
      const group = map.get(category) ?? { category, items: [] };
      group.items.push({ id: faq.id, question: faq.question, answer: faq.answer });
      map.set(category, group);
    }
    return [...map.values()];
  }, [faqs]);

  return (
    <ManagedPageView
      route="/faq"
      eyebrow="হেল্প সেন্টার"
      fallbackTitle="সাধারণ জিজ্ঞাসা"
      fallbackDescription="অর্ডার, ডেলিভারি, পেমেন্ট, ওয়ারেন্টি ও রিটার্ন নিয়ে সব উত্তর এক জায়গায়।"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {groups.length === 0 && (
            <div className="surface p-8 text-center">
              <p className="font-display text-[16px] font-bold text-ink-900">উত্তর হালনাগাদ হচ্ছে</p>
              <p className="mt-1 text-[12.5px] text-ink-500">ততক্ষণে সহায়তার জন্য আমাদের সাপোর্ট টিমে যোগাযোগ করুন।</p>
            </div>
          )}

          {groups.map((group) => (
            <section key={group.category} className="surface scroll-mt-28 p-5 sm:p-6">
              <h2 className="font-display text-[16px] font-bold text-ink-900">{group.category}</h2>
              <div className="mt-3 divide-y divide-ink-100">
                {group.items.map((item) => (
                  <details key={item.id} className="group py-3">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-4 marker:hidden">
                      <span className="text-[13px] font-semibold leading-snug text-ink-800 transition group-hover:text-brand-700">
                        {item.question}
                      </span>
                      <ChevronDown
                        size={16}
                        className="mt-0.5 shrink-0 text-ink-400 transition-transform group-open:rotate-180"
                      />
                    </summary>
                    <p className="mt-2 whitespace-pre-line pr-6 text-[12.5px] leading-relaxed text-ink-500">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="space-y-4">
          <div className="surface overflow-hidden">
            <div className="bg-ink-900 p-5 text-white">
              <Headphones size={20} className="text-brand-300" />
              <h2 className="mt-2 font-display text-[15px] font-bold">আরও সাহায্য দরকার?</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-white/60">
                শোরুম খোলা থাকার সময় আমাদের টিম উত্তর দেয় — {brand.hours.compact}; {brand.hours.closedDay} বন্ধ।
              </p>
            </div>
            <div className="space-y-2 p-4">
              <a href={brand.supportPhoneHref} className="btn btn-primary w-full">
                কল করুন {brand.supportPhone}
              </a>
              <Link href="/contact" className="btn btn-ghost w-full">
                মেসেজ পাঠান
              </Link>
            </div>
          </div>

          <div className="surface p-5">
            <Truck size={18} className="text-brand-600" />
            <h2 className="mt-2 font-display text-[14px] font-bold text-ink-900">ডেলিভারি এক নজরে</h2>
            <ul className="mt-3 space-y-2 text-[12px] text-ink-600">
              <li className="flex justify-between gap-3">
                <span className="text-ink-500">ঢাকার ভিতরে</span>
                <span className="font-semibold">৳৮০ · ২৪–৪৮ ঘণ্টা</span>
              </li>
              <li className="flex justify-between gap-3">
                <span className="text-ink-500">ঢাকার বাইরে</span>
                <span className="font-semibold">৳১২০ · ২–৪ দিন</span>
              </li>
              <li className="flex justify-between gap-3">
                <span className="text-ink-500">সেম-ডে (ঢাকা)</span>
                <span className="font-semibold">৳২৫০</span>
              </li>
              <li className="flex justify-between gap-3">
                <span className="text-ink-500">৫,০০০ টাকার বেশি অর্ডার</span>
                <span className="font-semibold text-success-500">FREESHIP কুপন</span>
              </li>
            </ul>
          </div>

          <div className="surface p-5">
            <MessageCircle size={18} className="text-brand-600" />
            <h2 className="mt-2 font-display text-[14px] font-bold text-ink-900">প্রয়োজনীয় পেজ</h2>
            <ul className="mt-3 space-y-2 text-[12px]">
              {[
                { label: "অর্ডার ট্র্যাক করুন", href: "/account/orders" },
                { label: "রিটার্ন পলিসি", href: "/return-policy" },
                { label: "ওয়ারেন্টি পলিসি", href: "/warranty-policy" },
                { label: "ডেলিভারি তথ্য", href: "/faq" },
              ].map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-ink-500 transition hover:text-brand-600">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </ManagedPageView>
  );
}
