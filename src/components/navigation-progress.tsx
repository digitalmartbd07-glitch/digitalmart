"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const SAFETY_MS = 10000;
const WATCH_MS = 120;

export function NavigationProgress() {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const creep = useRef<ReturnType<typeof setInterval> | null>(null);
  const watch = useRef<ReturnType<typeof setInterval> | null>(null);
  const safety = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishRef = useRef<() => void>(() => {});

  const clearTimers = () => {
    if (creep.current !== null) clearInterval(creep.current);
    if (watch.current !== null) clearInterval(watch.current);
    if (safety.current !== null) clearTimeout(safety.current);
    creep.current = watch.current = safety.current = null;
  };

  const finish = useCallback(() => {
    if (!running.current) return;
    running.current = false;
    clearTimers();
    const wrap = wrapRef.current;
    const bar = barRef.current;
    if (bar) {
      bar.style.transition = "width 220ms cubic-bezier(0.2, 0.7, 0.3, 1)";
      bar.style.width = "100%";
    }
    if (wrap) wrap.setAttribute("data-loading", "false");
    setBusy(false);
    if (hide.current !== null) clearTimeout(hide.current);
    hide.current = setTimeout(() => {
      if (wrap) {
        wrap.style.transition = "opacity 180ms ease";
        wrap.style.opacity = "0";
      }
      if (reset.current !== null) clearTimeout(reset.current);
      reset.current = setTimeout(() => {
        if (bar) {
          bar.style.transition = "none";
          bar.style.width = "0%";
        }
        reset.current = null;
      }, 200);
      hide.current = null;
    }, 240);
  }, []);

  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  const start = useCallback(() => {
    clearTimers();
    running.current = true;
    if (hide.current !== null) {
      clearTimeout(hide.current);
      hide.current = null;
    }
    if (reset.current !== null) {
      clearTimeout(reset.current);
      reset.current = null;
    }
    const wrap = wrapRef.current;
    const bar = barRef.current;
    if (wrap) {
      wrap.style.transition = "none";
      wrap.style.opacity = "1";
      wrap.setAttribute("data-loading", "true");
    }
    if (bar) {
      bar.style.transition = "none";
      bar.style.width = "8%";
    }
    setBusy(true);

    creep.current = setInterval(() => {
      const el = barRef.current;
      if (!el) return;
      const current = parseFloat(el.style.width) || 8;
      if (current < 90) el.style.width = `${Math.min(90, current + 1 + Math.random() * 4)}%`;
    }, 380);

    const from = `${window.location.pathname}${window.location.search}`;
    watch.current = setInterval(() => {
      if (`${window.location.pathname}${window.location.search}` !== from) finishRef.current();
    }, WATCH_MS);
    safety.current = setTimeout(() => finishRef.current(), SAFETY_MS);
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.dataset.noProgress !== undefined) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };
    document.addEventListener("click", onClick, true);
    const onPop = () => start();
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, [start]);

  useEffect(() => {
    finish();
  }, [pathname, finish]);

  useEffect(
    () => () => {
      clearTimers();
      if (hide.current !== null) clearTimeout(hide.current);
      if (reset.current !== null) clearTimeout(reset.current);
    },
    []
  );

  return (
    <div
      ref={wrapRef}
      aria-hidden
      data-loading="false"
      className="pointer-events-none fixed inset-x-0 top-0 z-[300] h-[3px]"
      style={{ opacity: 0 }}
    >
      <div
        ref={barRef}
        className="h-full bg-gradient-to-r from-[#ef4a23] via-[#ff8a5c] to-[#ef4a23] shadow-[0_0_8px_rgba(239,74,35,0.65)]"
        style={{ width: "0%" }}
      />
      <span className="sr-only" role="status" aria-live="polite">
        {busy ? "Loading page" : ""}
      </span>
    </div>
  );
}
