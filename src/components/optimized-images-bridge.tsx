"use client";

import { useEffect } from "react";

export function OptimizedImagesBridge() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* optimization simply stays inactive when service workers are blocked */
    });
  }, []);

  return null;
}
