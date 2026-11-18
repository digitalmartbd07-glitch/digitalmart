import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { ManagedPageView } from "@/components/content/managed-page";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: "যোগাযোগ করুন",
  description:
    "ফোন, হোয়াটসঅ্যাপ বা ইমেইলে ডিজিটালমার্ট বিডির সাথে যোগাযোগ করুন। শোরুম: কম্পিউটার সিটি সেন্টার (মাল্টিপ্ল্যান), নিউ এলিফ্যান্ট রোড, ঢাকা।",
};

const channels = [
  {
    icon: Phone,
    title: "সেলস ও সাপোর্ট",
    detail: brand.supportPhone,
    note: brand.hours.compact,
    href: brand.supportPhoneHref,
  },
  {
    icon: MessageCircle,
    title: "হোয়াটসঅ্যাপ",
    detail: brand.supportPhone,
    note: "স্টকের ছবি, দাম ও অর্ডার আপডেট",
    href: brand.whatsappHref,
  },
  {
    icon: Mail,
    title: "ইমেইল",
    detail: brand.supportEmail,
    note: "এক কার্যদিবসের মধ্যে উত্তর",
    href: `mailto:${brand.supportEmail}`,
  },
  {
    icon: MapPin,
    title: "শোরুম",
    detail: "কম্পিউটার সিটি সেন্টার",
    note: "লেভেল ৩, মাল্টিপ্ল্যান, নিউ এলিফ্যান্ট রোড",
    href: brand.map.link,
  },
];

export default function ContactPage() {
  return (
    <ManagedPageView
      route="/contact"
      eyebrow="আমরা পাশে আছি"
      fallbackTitle="যোগাযোগ করুন"
      fallbackDescription="স্টক, অর্ডার, ওয়ারেন্টি বা কাস্টম পিসি বিল্ড নিয়ে আমাদের ঢাকা টিমের সাথে কথা বলুন।"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
        <div>
          <ContactForm />

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {channels.map(({ icon: Icon, title, detail, note, href }) => (
              <a
                key={title}
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noreferrer" : undefined}
                className="surface group flex items-start gap-3 p-4 transition hover:border-brand-200"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    {title}
                  </span>
                  <span className="mt-0.5 block text-[13.5px] font-bold text-ink-900">{detail}</span>
                  <span className="mt-0.5 block text-[11.5px] text-ink-500">{note}</span>
                </span>
              </a>
            ))}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="surface overflow-hidden">
            <iframe
              title="Google Maps-এ ডিজিটালমার্ট বিডি শোরুম"
              src={brand.map.embed}
              loading="lazy"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="h-56 w-full border-0"
            />
            <div className="p-5">
              <h2 className="font-display text-[15px] font-bold text-ink-900">শোরুমের ঠিকানা</h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-600">
                {brand.address.shop}
                <br />
                {brand.address.building}
                <br />
                {brand.address.street}
                <br />
                {brand.address.area}
              </p>
              <a
                href={brand.map.link}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex text-[12px] font-semibold text-brand-600 hover:text-brand-700"
              >
                Google Maps-এ খুলুন →
              </a>
            </div>
          </div>

          <div className="surface p-5">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink-900">
              <Clock size={16} className="text-brand-600" /> শোরুমের সময়সূচি
            </h2>
            <dl className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">{brand.hours.days}</dt>
                <dd className="font-semibold text-ink-900">{brand.hours.time}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">{brand.hours.closedDay}</dt>
                <dd className="font-semibold text-ink-900">বন্ধ</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">সরকারি ছুটি</dt>
                <dd className="font-semibold text-ink-900">বন্ধ</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-lg bg-ink-50 p-3 text-[11.5px] leading-relaxed text-ink-500">
              অর্ডারের আপডেট দরকার? কল করার আগে{" "}
              <Link href="/account/orders" className="font-semibold text-brand-700">
                My orders
              </Link>{" "}
              থেকে ট্র্যাক করুন — সর্বশেষ অবস্থা সেখানেই দেখা যায়।
            </p>
          </div>
        </aside>
      </div>
    </ManagedPageView>
  );
}
