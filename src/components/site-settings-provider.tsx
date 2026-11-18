"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  defaultSiteSettings,
  mergeSettings,
  SETTINGS_STORAGE_KEY,
  type SiteSettings,
} from "@/lib/site-settings";

type SiteSettingsValue = {
  mounted: boolean;
  settings: SiteSettings;
  update: (updater: (previous: SiteSettings) => SiteSettings) => void;
  reset: () => void;
  draft: SiteSettings | null;
  dirty: boolean;
  beginDraft: () => void;
  updateDraft: (updater: (previous: SiteSettings) => SiteSettings) => void;
  commitDraft: () => void;
  discardDraft: () => void;
};

const SiteSettingsContext = createContext<SiteSettingsValue | null>(null);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [draft, setDraft] = useState<SiteSettings | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore browser-only settings after hydration
      setSettings(mergeSettings(raw ? (JSON.parse(raw) as Partial<SiteSettings>) : null));
    } catch {
      setSettings(defaultSiteSettings);
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage full or blocked */
    }
  }, [settings, mounted]);

  const update = useCallback((updater: (previous: SiteSettings) => SiteSettings) => {
    setSettings((previous) => updater(previous));
  }, []);

  const reset = useCallback(() => {
    setDraft(null);
    setSettings(defaultSiteSettings);
  }, []);

  const beginDraft = useCallback(() => {
    setDraft((current) => current ?? settings);
  }, [settings]);

  const updateDraft = useCallback((updater: (previous: SiteSettings) => SiteSettings) => {
    setDraft((previous) => (previous ? updater(previous) : previous));
  }, []);

  const commitDraft = useCallback(() => {
    setSettings((current) => draft ?? current);
    setDraft(null);
  }, [draft]);

  const discardDraft = useCallback(() => {
    setDraft(null);
  }, []);

  const dirty = useMemo(
    () => draft !== null && JSON.stringify(draft) !== JSON.stringify(settings),
    [draft, settings]
  );

  const value = useMemo(
    () => ({
      mounted,
      settings,
      update,
      reset,
      draft,
      dirty,
      beginDraft,
      updateDraft,
      commitDraft,
      discardDraft,
    }),
    [mounted, settings, update, reset, draft, dirty, beginDraft, updateDraft, commitDraft, discardDraft]
  );

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) throw new Error("useSiteSettings must be used inside SiteSettingsProvider");
  return context;
}
