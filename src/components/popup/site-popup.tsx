"use client";

import { useEffect, useState } from "react";
import { useSiteSettings } from "@/components/site-settings-provider";
import type { PopupItem } from "@/lib/site-settings";
import { PopupDialog } from "./popup-dialog";

const DISMISS_KEY = "dm_popup_dismissed_v1";
const SHOW_DELAY_MS = 900;

function readDismissed(): string[] {
  try {
    const raw = window.sessionStorage.getItem(DISMISS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

export function SitePopup() {
  const { mounted, settings } = useSiteSettings();
  const [active, setActive] = useState<PopupItem | null>(null);

  useEffect(() => {
    if (!mounted) return;
    const candidate = settings.popups.items.find(
      (item) => item.enabled && (item.media !== "none" || item.title || item.text)
    );
    if (!candidate) return;
    if (candidate.oncePerSession && readDismissed().includes(candidate.id)) return;
    const timer = setTimeout(() => setActive(candidate), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [mounted, settings.popups.items]);

  const close = () => {
    if (active) {
      try {
        const dismissed = readDismissed();
        if (!dismissed.includes(active.id)) dismissed.push(active.id);
        window.sessionStorage.setItem(DISMISS_KEY, JSON.stringify(dismissed.slice(-20)));
      } catch {
        /* storage blocked */
      }
    }
    setActive(null);
  };

  if (!active) return null;
  return <PopupDialog item={active} onClose={close} />;
}
