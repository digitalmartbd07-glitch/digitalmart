"use client";

import Link from "next/link";
import { useCatalog } from "@/components/catalog-provider";
import { useSiteSettings } from "@/components/site-settings-provider";

export function ProductBanner({ slug }: { slug: string }) {
  const { settings } = useSiteSettings();
  const { products, mounted } = useCatalog();
  const global = settings.identity.banner;

  const catalogBanner = mounted ? products.find((product) => product.slug === slug)?.banner ?? null : null;
  const effective = catalogBanner ?? (global.enabled && global.image ? global : null);

  if (!effective || !effective.image) return null;

  const image = (
    // eslint-disable-next-line @next/next/no-img-element -- admin-supplied banner (URL or uploaded data URL)
    <img
      src={effective.image}
      alt="Store offer banner"
      className="h-auto w-full rounded-2xl border border-ink-100 object-cover"
    />
  );

  return (
    <div className="mt-3">
      {effective.link ? (
        <Link href={effective.link} className="block transition-opacity hover:opacity-90">
          {image}
        </Link>
      ) : (
        image
      )}
    </div>
  );
}
