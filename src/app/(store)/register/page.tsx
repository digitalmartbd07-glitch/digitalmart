"use client";

import { Suspense, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mail, MapPin, Phone, ShieldCheck, Sparkles, UserPlus, UserRound } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { queueWelcome } from "@/components/auth/welcome-overlay";
import { useAuth } from "@/components/auth-provider";
import { trackEvent } from "@/lib/analytics";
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

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : null;
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => passwordScore(form.password), [form.password]);
  const next = safeNext(searchParams.get("next"));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (form.name.trim().length < 3) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) {
      setError("Enter a valid 11-digit mobile number (e.g. 01712345678).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setSubmitting(true);
    try {
      const { user, membership } = await register({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      trackEvent("login", "/register");
      queueWelcome({ name: user.name, role: user.role, tier: membership?.tier.id });
      router.replace(next ?? "/account");
    } catch (registerError) {
      setError(registerError instanceof Error ? registerError.message : "Could not create the account.");
      setSubmitting(false);
    }
  };

  const setField = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }));
    setError("");
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Order faster, save addresses and start earning reward points today."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
              Full name
            </label>
            <div className="relative">
              <UserRound size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                id="name"
                required
                autoComplete="name"
                value={form.name}
                onChange={setField("name")}
                placeholder="Rahim Ahmed"
                className="field pl-9"
              />
            </div>
          </div>
          <div>
            <label htmlFor="phone" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
              Mobile number
            </label>
            <div className="relative">
              <Phone size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                id="phone"
                required
                inputMode="numeric"
                autoComplete="tel"
                value={form.phone}
                onChange={setField("phone")}
                placeholder="01XXXXXXXXX"
                className="field pl-9"
              />
            </div>
          </div>
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
            Email address
          </label>
          <div className="relative">
            <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              id="email"
              required
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={setField("email")}
              placeholder="you@example.com"
              className="field pl-9"
            />
          </div>
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
            Password
          </label>
          <div className="relative">
            <ShieldCheck size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              id="password"
              required
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={form.password}
              onChange={setField("password")}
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
                  form.password ? (strength >= level ? strengthTones[strength] : "bg-ink-100") : "bg-ink-100"
                )}
              />
            ))}
            <span className="w-14 text-right text-[9.5px] font-semibold text-ink-400">
              {form.password ? strengthLabels[strength] : ""}
            </span>
          </div>
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
            {error}
          </p>
        )}
        <label className="flex items-start gap-2 text-[10.5px] leading-snug text-ink-500">
          <input type="checkbox" required className="mt-0.5 h-3.5 w-3.5 accent-brand-600" />
          <span>
            I agree to the <Link href="/terms" className="font-semibold text-brand-700 hover:underline">Terms &amp; Conditions</Link> and{" "}
            <Link href="/privacy-policy" className="font-semibold text-brand-700 hover:underline">Privacy Policy</Link>, and to receive
            order updates by SMS.
          </span>
        </label>
        <div className="flex items-center gap-2 rounded-lg border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-[10px] leading-relaxed text-amber-800">
          <Sparkles size={13} className="shrink-0 text-amber-500" />
          <span>
            You start as a <strong>Silver member</strong> — Gold, Platinum and Diamond unlock automatically as your orders and points grow.
          </span>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary w-full transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70"
        >
          <UserPlus size={15} /> {submitting ? "Creating account…" : "Create account"}
        </button>
        <p className="flex items-center justify-center gap-1 text-[9.5px] text-ink-400">
          <MapPin size={10} /> Save your delivery address once, reuse it at every checkout.
        </p>
      </form>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-6">
          <div className="mx-auto h-[520px] max-w-4xl animate-pulse rounded-2xl bg-ink-100" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
