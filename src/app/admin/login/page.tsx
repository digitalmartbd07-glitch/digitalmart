"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Info, Lock, LogIn, ShieldCheck, User } from "lucide-react";
import { AdminLogo } from "@/components/ui/logo";
import { DEFAULT_ADMIN, signIn } from "@/lib/admin-auth";
import { cn } from "@/lib/utils";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Enter both your username and password.");
      return;
    }
    setSubmitting(true);
    if (signIn(username, password)) {
      router.replace("/admin");
      return;
    }
    setSubmitting(false);
    setError("Incorrect username or password. Please try again.");
  };

  return (
    <div className="auth-gradient relative flex min-h-screen items-center justify-center overflow-hidden bg-[linear-gradient(130deg,#0b1224_0%,#0a2a6b_45%,#1157ff_85%,#f2591c_150%)] px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
          backgroundSize: "34px 34px",
        }}
      />
      <div className="auth-orb pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-flame-500/30 blur-3xl" />
      <div className="auth-orb-slow pointer-events-none absolute -right-20 bottom-1/4 h-80 w-80 rounded-full bg-brand-400/25 blur-3xl" />

      <div className="auth-pop relative w-full max-w-[400px]">
        <div className="rounded-3xl bg-white/95 p-7 shadow-[0_40px_80px_-30px_rgba(3,15,56,0.8)] ring-1 ring-white/40 backdrop-blur sm:p-9">
          <div className="auth-anim flex flex-col items-center text-center">
            <AdminLogo />
            <h1 className="mt-5 font-display text-[22px] font-extrabold tracking-tight text-ink-900">
              Admin dashboard
            </h1>
            <p className="mt-1 text-[12px] text-ink-500">Sign in to manage your storefront</p>
          </div>

          <form onSubmit={submit} className="auth-anim auth-anim-delay-1 mt-6 space-y-4">
            <div>
              <label htmlFor="admin-username" className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Username
              </label>
              <div className="relative">
                <User size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
                <input
                  id="admin-username"
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value);
                    setError("");
                  }}
                  placeholder="admin"
                  autoComplete="username"
                  className={cn("field h-11 w-full py-0 pl-9 text-[13px]", error && "border-deal-500")}
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Password
              </label>
              <div className="relative">
                <Lock size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className={cn("field h-11 w-full py-0 pl-9 pr-10 text-[13px]", error && "border-deal-500")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {error && <p className="mt-1.5 text-[10.5px] font-semibold text-deal-500">{error}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary flex h-11 w-full items-center justify-center gap-2 text-[13px] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70"
            >
              {submitting ? "Signing in…" : "Sign in"} <LogIn size={15} />
            </button>
          </form>

          <div className="auth-anim auth-anim-delay-2 mt-5 rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-700">
              <Info size={12} /> Default sign-in
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-brand-900/80">
              Username <code className="rounded bg-white px-1 py-0.5 font-bold ring-1 ring-brand-100">{DEFAULT_ADMIN.username}</code>{" "}
              · Password <code className="rounded bg-white px-1 py-0.5 font-bold ring-1 ring-brand-100">{DEFAULT_ADMIN.password}</code>
            </p>
            <p className="mt-1 text-[10.5px] text-brand-900/60">Change both later from Account &amp; security in the dashboard.</p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-4 text-[11px] text-white/70">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={12} className="text-emerald-300" /> Demo-mode login — stored in this browser only
          </span>
          <Link href="/" className="font-semibold text-white transition hover:text-white/80">
            Back to store
          </Link>
        </div>
      </div>
    </div>
  );
}
