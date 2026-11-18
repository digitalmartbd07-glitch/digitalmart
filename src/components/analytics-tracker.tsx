"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useCatalog } from "@/components/catalog-provider";
import { endPresence, touchPresence, trackEvent } from "@/lib/analytics";

export function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { products } = useCatalog();
  const lastPath = useRef<string | null>(null);
  const lastSearch = useRef<string | null>(null);

  useEffect(() => {
    if (pathname.startsWith("/admin") || lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackEvent("page", pathname);
    if (pathname.startsWith("/product/")) {
      const slug = pathname.split("/")[2] ?? "";
      const product = products.find((item) => item.slug === slug);
      trackEvent("product", pathname, product?.name || slug);
    }
  }, [pathname, products]);

  useEffect(() => {
    const term = searchParams.get("q")?.trim();
    if (!term) return;
    const key = `${pathname}?${term}`;
    if (lastSearch.current === key) return;
    lastSearch.current = key;
    trackEvent("search", pathname, term);
  }, [pathname, searchParams]);

  useEffect(() => {
    let tabId = window.sessionStorage.getItem("dm_analytics_tab");
    if (!tabId) {
      tabId = `tab-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      window.sessionStorage.setItem("dm_analytics_tab", tabId);
    }
    touchPresence(tabId);
    const timer = window.setInterval(() => touchPresence(tabId), 8000);
    const leave = () => endPresence(tabId);
    window.addEventListener("pagehide", leave);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", leave);
    };
  }, []);

  return null;
}
