"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { AdminLogo, Logo } from "@/components/ui/logo";
import { tierById, type TierId } from "@/lib/tiers";
import { cn } from "@/lib/utils";

type WelcomePayload = {
  name: string;
  role: "customer" | "admin" | "editor";
  tier?: TierId;
};

const STORAGE_KEY = "dm_welcome";
const EVENT_NAME = "dm-welcome";

/** Queue the post sign-in welcome card; the overlay picks it up on the next storefront or admin page. */
export function queueWelcome(payload: WelcomePayload) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* private mode — welcome card is a nicety, never block sign-in */
  }
  try {
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    /* no window (server render) */
  }
}

export function WelcomeOverlay() {
  const [payload, setPayload] = useState<WelcomePayload | null>(null);
  const [leaving, setLeaving] = useState(false);

  const dismiss = useCallback(() => setLeaving(true), []);

  const readQueued = useCallback(() => {
    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      return;
    }
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored) as WelcomePayload;
      if (parsed?.name) {
        setLeaving(false);
        setPayload(parsed);
      }
    } catch {
      /* ignore malformed payloads */
    }
  }, []);

  useEffect(() => {
    // The storefront layout stays mounted across client navigation, so listen for sign-in
    // events instead of only reading once on mount.
    readQueued();
    window.addEventListener(EVENT_NAME, readQueued);
    return () => window.removeEventListener(EVENT_NAME, readQueued);
  }, [readQueued]);

  useEffect(() => {
    if (!payload) return;
    const hide = window.setTimeout(dismiss, 3600);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", escape);
    return () => {
      window.clearTimeout(hide);
      window.removeEventListener("keydown", escape);
    };
  }, [payload, dismiss]);

  useEffect(() => {
    if (!leaving) return;
    const clear = window.setTimeout(() => setPayload(null), 520);
    return () => window.clearTimeout(clear);
  }, [leaving]);

  if (!payload) return null;

  const isStaff = payload.role === "admin" || payload.role === "editor";
  const tier = payload.tier ? tierById(payload.tier) : null;
  const firstName = payload.name.trim().split(/\s+/)[0] || payload.name;
  const headline = `Welcome back, ${firstName}`;

  return (
    <div
      role="dialog"
      aria-label="Welcome"
      onClick={dismiss}
      className={cn(
        "welcome-overlay fixed inset-0 z-[130] flex cursor-pointer items-center justify-center overflow-hidden bg-[#070d1d]/95 px-4 backdrop-blur-sm",
        leaving && "is-leaving"
      )}
    >
      <div className="auth-gradient pointer-events-none absolute inset-0 bg-[linear-gradient(130deg,#0b1224_0%,#0a2a6b_45%,#1157ff_90%)] opacity-90" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.55) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.55) 1px, transparent 1px)",
          backgroundSize: "38px 38px",
        }}
      />
      <div className="auth-orb pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-brand-400/30 blur-3xl" />
      <div className="auth-orb-slow pointer-events-none absolute -right-24 bottom-1/4 h-96 w-96 rounded-full bg-flame-500/20 blur-3xl" />

      <div className="welcome-card relative w-full max-w-xl text-center text-white">
        <div className="flex justify-center">
          {isStaff ? <AdminLogo /> : <Logo dark compact />}
        </div>

        <p className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200">
          <ShieldCheck size={12} /> Signed in securely
        </p>

        <h2 className="mt-4 font-display text-[34px] font-extrabold leading-tight tracking-tight sm:text-[44px]" aria-live="polite">
          {headline.split("").map((char, index) => (
            <span
              key={`${char}-${index}`}
              className="welcome-letter"
              style={{ animationDelay: `${0.08 + index * 0.028}s, 0s` }}
            >
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </h2>

        <p className="welcome-line mx-auto mt-4 h-px w-40 bg-gradient-to-r from-transparent via-brand-300/80 to-transparent" />

        {isStaff ? (
          <div className="welcome-card mt-6 space-y-2" style={{ animationDelay: "0.3s" }}>
            <p className="font-display text-[15px] font-bold text-white">Dashboard unlocked</p>
            <p className="mx-auto max-w-sm text-[12px] leading-relaxed text-white/60">
              Full access to the storefront and the admin panel — orders, catalog, reports and settings are ready.
            </p>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center gap-2">
            {tier && (
              <span
                className={cn(
                  "welcome-card inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ring-1",
                  tier.chip
                )}
                style={{ animationDelay: "0.24s" }}
              >
                <Sparkles size={12} /> {tier.label} member
              </span>
            )}
            <p className="welcome-card mx-auto max-w-sm text-[12px] leading-relaxed text-white/60" style={{ animationDelay: "0.32s" }}>
              {tier?.id === "silver"
                ? "Your account starts at Silver and upgrades automatically as your points and orders grow."
                : `${tier?.tagline ?? "Welcome aboard — your account is ready."}`}
            </p>
          </div>
        )}

        <div className="welcome-card mx-auto mt-7 flex items-center justify-center gap-2 text-[11px] font-semibold text-white/70" style={{ animationDelay: "0.42s" }}>
          <span className="inline-flex h-1.5 w-24 overflow-hidden rounded-full bg-white/15">
            <span className="welcome-line block h-full w-full rounded-full bg-gradient-to-r from-brand-300 to-flame-400" />
          </span>
          {isStaff ? "Opening your dashboard" : "Opening your account"}
          <ArrowRight size={12} className="animate-pulse" />
        </div>

        <p className="mt-6 text-[10px] text-white/35">Click anywhere to continue</p>
      </div>
    </div>
  );
}
