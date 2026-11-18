"use client";

import { useState } from "react";
import { CheckCircle2, Mail, Send } from "lucide-react";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(120deg,#0b1224_0%,#0a2a6b_55%,#1157ff_100%)] px-5 py-7 sm:px-8">
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl" />
      <div className="relative flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
        <div className="max-w-lg">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-100 ring-1 ring-white/15">
            <Mail size={11} /> Newsletter
          </p>
          <h2 className="mt-2.5 font-display text-[22px] font-extrabold tracking-tight text-white sm:text-[26px]">
            Get the best tech deals first
          </h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-white/60">
            New arrivals, restocks and exclusive coupon codes — one email a week, no spam.
          </p>
        </div>

        {done ? (
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-[12.5px] font-semibold text-white">
            <CheckCircle2 size={18} className="text-emerald-300" />
            You&apos;re subscribed. Watch your inbox for deals.
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!email.trim()) return;
              setDone(true);
            }}
            className="flex w-full max-w-md items-center gap-2 rounded-xl border border-white/15 bg-white/10 p-1.5 backdrop-blur"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address"
              className="h-10 min-w-0 flex-1 bg-transparent px-3 text-[12.5px] text-white outline-none placeholder:text-white/45"
            />
            <button type="submit" className="btn h-10 bg-white px-4 text-ink-900 hover:bg-brand-50">
              Subscribe <Send size={14} />
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
