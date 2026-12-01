"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SESSION_KEY = "dm_visit_session_v1";
const PING_MS = 90_000;

function sessionId() {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing && existing.length >= 8) return existing;
    const created = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    window.sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function send(payload: Record<string, unknown>) {
  try {
    void fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    /* ignore */
  }
}

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    const id = sessionId();
    const type = pathname.startsWith("/product/") ? "product" : pathname.startsWith("/search") ? "search" : "page";
    send({
      sessionId: id,
      path: pathname,
      type,
      label: (document.title || pathname).slice(0, 160),
    });
  }, [pathname]);

  useEffect(() => {
    const id = sessionId();
    const ping = () => {
      if (document.visibilityState !== "visible") return;
      if (window.location.pathname.startsWith("/admin")) return;
      send({ sessionId: id, path: window.location.pathname, ping: true });
    };
    const initial = window.setTimeout(ping, 1200);
    const timer = window.setInterval(ping, PING_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") ping();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
