"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useCatalog } from "@/components/catalog-provider";
import { GA_MEASUREMENT_ID, gaTrack } from "@/lib/google-analytics";

// Page views are sent manually on route change, so the automatic one must stay off.
const snippet = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}',{send_page_view:false});`;

const ignored = (pathname: string) =>
  pathname.startsWith("/admin") || pathname.startsWith("/documents") || pathname.startsWith("/api");

export function GoogleAnalytics() {
  const pathname = usePathname();
  const { mounted, products } = useCatalog();
  const lastPage = useRef<string | null>(null);
  const lastView = useRef<string | null>(null);

  useEffect(() => {
    if (ignored(pathname) || lastPage.current === pathname) return;
    lastPage.current = pathname;
    gaTrack("page_view", {
      page_path: pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname]);

  useEffect(() => {
    if (!mounted || ignored(pathname) || !pathname.startsWith("/product/")) return;
    const slug = pathname.split("/")[2] ?? "";
    if (!slug || lastView.current === slug) return;
    const product = products.find((item) => item.slug === slug);
    if (!product) return;
    lastView.current = slug;
    gaTrack("view_item", {
      currency: "BDT",
      value: product.price,
      items: [
        {
          item_id: product.slug,
          item_name: product.name,
          item_category: product.category,
          price: product.price,
          quantity: 1,
        },
      ],
    });
  }, [mounted, pathname, products]);

  return (
    <>
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />
      <script dangerouslySetInnerHTML={{ __html: snippet }} />
    </>
  );
}
