"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Info, UserPlus } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  return (
    <AuthShell
      title="Create your account"
      subtitle="Faster checkout, saved addresses and order tracking."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {submitted ? (
        <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-[11.5px] leading-relaxed text-brand-900">
          <p className="flex items-center gap-1.5 font-bold">
            <Info size={14} /> Accounts arrive with the backend
          </p>
          <p className="mt-1 text-brand-800/80">
            Registration will open once our secure login service is connected. Until then you can place orders as a guest
            — no account needed.
          </p>
          <div className="mt-3 flex gap-2">
            <Link href="/products" className="btn btn-primary h-9 text-[11px]">
              Start shopping
            </Link>
            <Link href="/checkout" className="btn btn-ghost h-9 text-[11px]">
              Go to checkout
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
          }}
          className="space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                Full name
              </label>
              <input id="name" required placeholder="Rahim Ahmed" className="field" />
            </div>
            <div>
              <label htmlFor="phone" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                Mobile number
              </label>
              <input id="phone" required inputMode="numeric" placeholder="01XXXXXXXXX" className="field" />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
              Email address
            </label>
            <input id="email" required type="email" placeholder="you@example.com" className="field" />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
              Password
            </label>
            <div className="relative">
              <input id="password" required type={showPassword ? "text" : "password"} placeholder="At least 8 characters" className="field pr-10" />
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
          <label className="flex items-start gap-2 text-[10.5px] leading-snug text-ink-500">
            <input type="checkbox" required className="mt-0.5 h-3.5 w-3.5 accent-brand-600" />
            I agree to the Terms & Conditions and Privacy Policy, and to receive order updates by SMS.
          </label>
          <button type="submit" className="btn btn-primary w-full transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]">
            <UserPlus size={15} /> Create account
          </button>
        </form>
      )}
    </AuthShell>
  );
}
