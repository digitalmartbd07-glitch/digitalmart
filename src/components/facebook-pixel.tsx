"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useCatalog } from "@/components/catalog-provider";
import { FB_PIXEL_ID, fbTrack } from "@/lib/facebook-pixel";

const baseSnippet = `!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window,document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${FB_PIXEL_ID}');`;

const ignored = (pathname: string) =>
  pathname.startsWith("/admin") || pathname.startsWith("/documents") || pathname.startsWith("/api");

export function FacebookPixel() {
  const pathname = usePathname();
  const { mounted, products } = useCatalog();
  const lastPage = useRef<string | null>(null);
  const lastView = useRef<string | null>(null);

  useEffect(() => {
    if (ignored(pathname) || lastPage.current === pathname) return;
    lastPage.current = pathname;
    fbTrack("PageView");
  }, [pathname]);

  useEffect(() => {
    if (!mounted || ignored(pathname) || !pathname.startsWith("/product/")) return;
    const slug = pathname.split("/")[2] ?? "";
    if (!slug || lastView.current === slug) return;
    const product = products.find((item) => item.slug === slug);
    if (!product) return;
    lastView.current = slug;
    fbTrack("ViewContent", {
      content_ids: [product.slug],
      content_name: product.name,
      content_type: "product",
      value: product.price,
      currency: "BDT",
    });
  }, [mounted, pathname, products]);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: baseSnippet }} />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element -- Meta pixel noscript fallback */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${FB_PIXEL_ID}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
