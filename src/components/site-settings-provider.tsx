"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  defaultSiteSettings,
  mergeSettings,
  SETTINGS_STORAGE_KEY,
  type SiteSettings,
} from "@/lib/site-settings";

type SyncStatus = "local" | "synced" | "error";

type PullResult = "skip" | "empty" | "synced" | "error";

type SiteSettingsValue = {
  mounted: boolean;
  syncStatus: SyncStatus;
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
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");

  const settingsRef = useRef<SiteSettings>(settings);
  const syncReadyRef = useRef(false);
  const skipNextPushRef = useRef(false);
  const lastPushedAtRef = useRef<string | null>(null);
  const lastAppliedAtRef = useRef<string | null>(null);
  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingPushRef = useRef<SiteSettings | null>(null);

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

  const pull = useCallback(async (): Promise<PullResult> => {
    try {
      const response = await fetch("/api/content?doc=settings", { cache: "no-store" });
      const body = (await response.json()) as {
        configured: boolean;
        data?: unknown;
        updatedAt?: string | null;
        error?: string;
      };
      if (!body.configured) {
        setSyncStatus("local");
        return "skip";
      }
      if (body.error) {
        setSyncStatus("error");
        return "error";
      }
      setSyncStatus("synced");
      if (!body.updatedAt) return "empty";
      if (body.updatedAt !== lastPushedAtRef.current && body.updatedAt !== lastAppliedAtRef.current) {
        lastAppliedAtRef.current = body.updatedAt;
        if (body.data) {
          const remote = mergeSettings(body.data as Partial<SiteSettings>);
          skipNextPushRef.current = true;
          settingsRef.current = remote;
          setSettings(remote);
          setDraft(null);
        }
      }
      return "synced";
    } catch {
      setSyncStatus("error");
      return "error";
    }
  }, []);

  const pushNow = useCallback(async (next: SiteSettings) => {
    try {
      const response = await fetch("/api/content?doc=settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: next }),
      });
      const body = (await response.json()) as { configured: boolean; ok?: boolean; updatedAt?: string };
      if (!body.configured) {
        setSyncStatus("local");
        return;
      }
      if (body.ok && body.updatedAt) {
        lastPushedAtRef.current = body.updatedAt;
        setSyncStatus("synced");
      } else {
        setSyncStatus("error");
      }
    } catch {
      setSyncStatus("error");
    }
  }, []);

  const flushPush = useCallback(() => {
    const next = pendingPushRef.current;
    pendingPushRef.current = null;
    if (next) void pushNow(next);
  }, [pushNow]);

  const schedulePush = useCallback(
    (next: SiteSettings) => {
      if (!syncReadyRef.current) return;
      pendingPushRef.current = next;
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
      pushTimerRef.current = setTimeout(flushPush, 600);
    },
    [flushPush]
  );

  const checkVersion = useCallback(async () => {
    if (document.visibilityState === "hidden") return;
    try {
      const response = await fetch("/api/content/version?doc=settings", { cache: "no-store" });
      const body = (await response.json()) as { configured?: boolean; updatedAt?: string | null };
      if (!body.configured || !body.updatedAt) return;
      if (body.updatedAt === lastAppliedAtRef.current || body.updatedAt === lastPushedAtRef.current) return;
      await pull();
    } catch {
      /* transient network failure — the next tick retries */
    }
  }, [pull]);

  useEffect(() => {
    if (!mounted) return;
    let cancelled = false;
    void (async () => {
      const status = await pull();
      if (cancelled) return;
      if (status === "empty") {
        await pushNow(settingsRef.current);
      }
      syncReadyRef.current = true;
      pollTimerRef.current = setInterval(() => {
        void checkVersion();
      }, 10000);
    })();
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkVersion();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [mounted, pull, pushNow, checkVersion]);

  useEffect(() => {
    if (!mounted) return;
    settingsRef.current = settings;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage full or blocked */
    }
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    schedulePush(settings);
  }, [settings, mounted, schedulePush]);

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
      syncStatus,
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
    [mounted, syncStatus, settings, update, reset, draft, dirty, beginDraft, updateDraft, commitDraft, discardDraft]
  );

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) throw new Error("useSiteSettings must be used inside SiteSettingsProvider");
  return context;
}
