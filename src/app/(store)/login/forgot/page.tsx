"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { apiFetch } from "@/lib/api-client";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!identifier.trim()) {
      setError("Enter the email or mobile number on your account.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await apiFetch<{ ok: boolean }>("/api/auth/forgot", {
        method: "POST",
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the reset link. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={sent ? "Check your inbox" : "Forgot your password?"}
      subtitle={
        sent
          ? "If an account matches those details, a reset link is on its way."
          : "We'll email you a secure link to choose a new password."
      }
      footer={
        <Link href="/login" className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
          <ArrowLeft size={12} /> Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
          <span className="auth-pop mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-500 text-white">
            <CheckCircle2 size={22} />
          </span>
          <p className="mt-3 text-[12.5px] font-bold text-emerald-900">Reset link sent</p>
          <p className="mt-1 text-[11px] leading-relaxed text-emerald-800/80">
            The link works once and expires after 60 minutes. If nothing arrives, check the spam folder or contact our
            hotline 01709-867815.
          </p>
          <button type="button" onClick={() => setSent(false)} className="btn btn-ghost mt-3 h-9 text-[11px]">
            Use a different number or email
          </button>
        </div>
      ) : (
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
                autoFocus
                autoComplete="username"
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  setError("");
                }}
                placeholder="you@example.com or 01XXXXXXXXX"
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
            disabled={submitting}
            className="btn btn-primary w-full transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70"
          >
            <KeyRound size={15} /> {submitting ? "Sending link…" : "Send reset link"}
          </button>
          <p className="flex items-start gap-2 rounded-lg bg-ink-50 px-3 py-2 text-[10px] leading-relaxed text-ink-500">
            <ShieldCheck size={13} className="mt-0.5 shrink-0 text-emerald-500" />
            For your safety we never reveal whether an account exists. Every reset request is logged for the admin team.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
