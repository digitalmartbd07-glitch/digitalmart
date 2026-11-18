"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSiteSettings } from "@/components/site-settings-provider";

const DEFAULT_ICON = "/favicon.ico";
const DEFAULT_TITLE_PATTERN = /(\s+[—|]\s+DigitalMart BD.*|\s+—\s+Tech, Gear, More.*)$/;

export function IdentityBridge() {
  const pathname = usePathname();
  const { settings } = useSiteSettings();
  const { storeName, faviconUrl } = settings.identity;
  const appliedSuffix = useRef("");

  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    const href = faviconUrl || DEFAULT_ICON;
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    if (link.getAttribute("href") !== href) link.setAttribute("href", href);
  }, [faviconUrl]);

  useEffect(() => {
    let base = document.title;
    if (appliedSuffix.current && base.endsWith(appliedSuffix.current)) {
      base = base.slice(0, base.length - appliedSuffix.current.length);
    }
    base = base.replace(DEFAULT_TITLE_PATTERN, "");
    const suffix = storeName ? ` | ${storeName}` : "";
    appliedSuffix.current = suffix;
    document.title = `${base}${suffix}`;
  }, [pathname, storeName]);

  return null;
}
