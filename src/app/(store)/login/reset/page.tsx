"use client";

import { Suspense, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { queueWelcome } from "@/components/auth/welcome-overlay";
import { apiFetch } from "@/lib/api-client";
import type { AuthUser } from "@/components/auth-provider";
import type { Membership, TierId } from "@/lib/tiers";
import { cn } from "@/lib/utils";

const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"];
const strengthTones = ["bg-ink-200", "bg-red-400", "bg-amber-400", "bg-sky-500", "bg-emerald-500"];

function passwordScore(value: string) {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.min(4, value.length < 8 ? 1 : score);
}

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const strength = useMemo(() => passwordScore(password), [password]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is missing its token. Request a new link.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const body = await apiFetch<{ user: AuthUser; membership: Membership | null }>("/api/auth/reset", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
      queueWelcome({
        name: body.user.name,
        role: body.user.role,
        tier: (body.membership?.tier.id ?? undefined) as TierId | undefined,
      });
      window.setTimeout(() => {
        router.replace(body.user.role === "customer" ? "/account" : "/admin");
      }, 1400);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not reset the password. Request a new link.");
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={done ? "Password updated" : "Choose a new password"}
      subtitle={done ? "Signing you in with your new password…" : "Use at least 8 characters, mixing letters and numbers."}
      footer={
        <Link href="/login" className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
          <ArrowLeft size={12} /> Back to sign in
        </Link>
      }
    >
      {done ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
          <span className="auth-pop mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-500 text-white">
            <CheckCircle2 size={22} />
          </span>
          <p className="mt-3 text-[12.5px] font-bold text-emerald-900">All set — taking you to your account</p>
          <p className="mt-1 text-[11px] leading-relaxed text-emerald-800/80">
            Every other device has been signed out for your safety.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3.5">
          {!token && (
            <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
              This link is incomplete. <Link href="/login/forgot" className="underline">Request a new reset link</Link>.
            </p>
          )}
          <div>
            <label htmlFor="new-password" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
              New password
            </label>
            <div className="relative">
              <Lock size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                id="new-password"
                required
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                placeholder="At least 8 characters"
                className="field pl-9 pr-10"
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
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors duration-300",
                    password ? (strength >= level ? strengthTones[strength] : "bg-ink-100") : "bg-ink-100"
                  )}
                />
              ))}
              <span className="w-14 text-right text-[9.5px] font-semibold text-ink-400">
                {password ? strengthLabels[strength] : ""}
              </span>
            </div>
          </div>
          <div>
            <label htmlFor="confirm-password" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
              Confirm new password
            </label>
            <div className="relative">
              <ShieldCheck size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                id="confirm-password"
                required
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value);
                  setError("");
                }}
                placeholder="Repeat the password"
                className="field pl-9"
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting || !token}
            className="btn btn-primary w-full transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70"
          >
            <ShieldCheck size={15} /> {submitting ? "Updating password…" : "Update password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-6">
          <div className="mx-auto h-[420px] max-w-4xl animate-pulse rounded-2xl bg-ink-100" />
        </div>
      }
    >
      <ResetForm />
    </Suspense>
  );
}
