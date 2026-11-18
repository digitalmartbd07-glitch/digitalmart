"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Info, LogIn } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { trackEvent } from "@/lib/analytics";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to view your orders, wishlist and saved addresses."
      footer={
        <>
          New to DigitalMart?{" "}
          <Link href="/register" className="font-bold text-brand-700 hover:underline">
            Create an account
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
            This storefront preview runs without a login server. You can browse, use the cart and place a COD order as a
            guest right now — your order will appear in <span className="font-semibold">My orders</span> on this device.
          </p>
          <div className="mt-3 flex gap-2">
            <Link href="/products" className="btn btn-primary h-9 text-[11px]">
              Continue shopping
            </Link>
            <Link href="/account/orders" className="btn btn-ghost h-9 text-[11px]">
              My orders
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            trackEvent("login", "/login");
            setSubmitted(true);
          }}
          className="space-y-3.5"
        >
          <div>
            <label htmlFor="identifier" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
              Email or mobile number
            </label>
            <input id="identifier" required placeholder="you@example.com or 01XXXXXXXXX" className="field" />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="password" className="text-[10.5px] font-semibold text-ink-500">
                Password
              </label>
              <Link href="/contact" className="text-[10px] font-semibold text-brand-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input id="password" required type={showPassword ? "text" : "password"} placeholder="Enter your password" className="field pr-10" />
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
          <label className="flex items-center gap-2 text-[11px] text-ink-500">
            <input type="checkbox" className="h-3.5 w-3.5 accent-brand-600" /> Keep me signed in
          </label>
          <button type="submit" className="btn btn-primary w-full transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]">
            <LogIn size={15} /> Sign in
          </button>
          <p className="rounded-lg bg-ink-50 px-3 py-2 text-[10px] leading-relaxed text-ink-500">
            Preview note: customer accounts will be activated when the admin backend is connected. Guest checkout is fully
            available.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
