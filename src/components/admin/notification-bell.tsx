"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

export function NotificationBell() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch("/api/admin/notifications?unread=1&limit=1", { cache: "no-store" });
        if (!response.ok) return;
        const body = (await response.json()) as { ok?: boolean; unread?: number };
        if (alive && typeof body.unread === "number") setUnread(body.unread);
      } catch {
        /* transient network failure — next tick retries */
      }
    };
    const timer = window.setTimeout(() => void load(), 0);
    const interval = window.setInterval(() => void load(), 45_000);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <Link
      href="/admin/notifications"
      aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
      className="relative grid h-[42px] w-[42px] place-items-center rounded-[9px] border border-[#e6eaf0] bg-white text-[#16202e] transition hover:bg-[#f8fafc]"
    >
      <Bell size={16} />
      {unread > 0 && (
        <span className="absolute -right-1.5 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-[#ef4a23] px-1 py-0.5 text-[9.5px] font-extrabold leading-none text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
