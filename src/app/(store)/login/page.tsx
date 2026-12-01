"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, GitCompareArrows, Heart, LogIn, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { queueWelcome } from "@/components/auth/welcome-overlay";
import { useAuth } from "@/components/auth-provider";
import { trackEvent } from "@/lib/analytics";

const perks = [
  { icon: ShieldCheck, label: "Orders need a signed-in account" },
  { icon: Heart, label: "Wishlist synced on every device" },
  { icon: GitCompareArrows, label: "Compare specs side by side" },
  { icon: Sparkles, label: "Silver tier from day one" },
];

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : null;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!identifier.trim() || !password) {
      setError("Enter your email or mobile number and password.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const { user, membership } = await login(identifier.trim(), password);
      trackEvent("login", "/login");
      queueWelcome({ name: user.name, role: user.role, tier: membership?.tier.id });
      const isStaff = user.role === "admin" || user.role === "editor";
      router.replace(isStaff ? "/admin" : safeNext(searchParams.get("next")) ?? "/account");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Could not sign in. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to order, track deliveries and keep your wishlist in sync."
      footer={
        <>
          New to Digital Mart?{" "}
          <Link href="/register" className="font-bold text-brand-700 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label htmlFor="identifier" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
            Email or mobile number
          </label>
          <div className="relative">
            <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              id="identifier"
              required
              autoComplete="username"
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                setError("");
              }}
              placeholder="you@example.com or 01XXXXXXXXX"
              className="field pl-9 transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgba(17,87,255,0.08)]"
            />
          </div>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="password" className="text-[10.5px] font-semibold text-ink-500">
              Password
            </label>
            <Link href="/login/forgot" className="text-[10px] font-semibold text-brand-600 hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              id="password"
              required
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              placeholder="Enter your password"
              className="field pl-9 pr-10 transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgba(17,87,255,0.08)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center text-ink-400 hover:text-ink-700"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
            {error}
          </p>
        )}
        <label className="flex items-center gap-2 text-[11px] text-ink-500">
          <input type="checkbox" defaultChecked className="h-3.5 w-3.5 accent-brand-600" /> Keep me signed in
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary group w-full transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70"
        >
          <LogIn size={15} className="transition-transform duration-200 group-hover:-translate-x-0.5" />{" "}
          {submitting ? "Signing in…" : "Sign in"}
        </button>
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {perks.map((perk) => (
            <span key={perk.label} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-50 px-2 py-1.5 text-[9.5px] font-semibold text-ink-500">
              <perk.icon size={11} className="text-brand-500" /> {perk.label}
            </span>
          ))}
        </div>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-6">
          <div className="mx-auto h-[440px] max-w-4xl animate-pulse rounded-2xl bg-ink-100" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
