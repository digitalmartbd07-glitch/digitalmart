"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Eye, EyeOff, Lock, LogIn, Mail, ShieldCheck, ShoppingBag } from "lucide-react";
import { AdminLogo } from "@/components/ui/logo";
import { queueWelcome } from "@/components/auth/welcome-overlay";
import { useAuth } from "@/components/auth-provider";
import { cn } from "@/lib/utils";

const floaters = [
  { icon: ShoppingBag, label: "Orders live", className: "left-[6%] top-[22%] hidden xl:flex" },
  { icon: ShieldCheck, label: "Sessions secured", className: "right-[7%] top-[30%] hidden xl:flex" },
  { icon: BarChart3, label: "Reports ready", className: "left-[9%] bottom-[24%] hidden xl:flex" },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter both your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      const { user } = await login(email, password);
      if (user.role !== "admin" && user.role !== "editor") {
        await logout();
        setError("This account does not have dashboard access.");
        return;
      }
      queueWelcome({ name: user.name, role: user.role });
      router.replace("/admin");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Incorrect email or password. Please try again.");
    } finally {
      setSubmitting(false);
    }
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

      {floaters.map((floater, index) => (
        <span
          key={floater.label}
          className={cn(
            "dm-icon-float absolute items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[11px] font-semibold text-white/80 backdrop-blur",
            floater.className
          )}
          style={{ animationDelay: `${index * 0.8}s` }}
        >
          <floater.icon size={13} className="text-brand-200" />
          {floater.label}
        </span>
      ))}

      <div className="auth-pop relative w-full max-w-[400px]">
        <div className="relative overflow-hidden rounded-3xl bg-white/95 p-7 shadow-[0_40px_80px_-30px_rgba(3,15,56,0.8)] ring-1 ring-white/40 backdrop-blur sm:p-9">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(90deg,#1157ff,#f2591c,#1157ff)] bg-[length:200%_100%] auth-gradient" />
          <div className="auth-anim flex flex-col items-center text-center">
            <AdminLogo />
            <h1 className="mt-5 font-display text-[22px] font-extrabold tracking-tight text-ink-900">
              Admin dashboard
            </h1>
            <p className="mt-1 text-[12px] text-ink-500">Sign in to manage your storefront</p>
          </div>

          <form onSubmit={submit} className="auth-anim auth-anim-delay-1 mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Email address
              </label>
              <div className="relative">
                <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  placeholder="you@digitalmartbd.com"
                  autoComplete="email"
                  className={cn("field h-11 w-full py-0 pl-9 text-[13px]", error && "border-deal-500")}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="admin-password" className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Password
                </label>
                <Link href="/login/forgot" className="text-[10px] font-semibold text-brand-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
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
              <ShieldCheck size={12} /> Staff access only
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-brand-900/80">
              Admins keep full access to every storefront and dashboard page. Sign-in attempts are rate-limited and
              logged with location for the security report.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-4 text-[11px] text-white/70">
          <Link href="/" className="font-semibold text-white transition hover:text-white/80">
            Back to store
          </Link>
          <span className="h-3 w-px bg-white/20" />
          <Link href="/login" className="font-semibold text-white transition hover:text-white/80">
            Customer sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
