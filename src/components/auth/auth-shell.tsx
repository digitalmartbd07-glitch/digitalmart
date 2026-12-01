import Link from "next/link";
import { CheckCircle2, Crown, Gem, Headphones, Medal, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { brand } from "@/lib/brand";

const perks = [
  { icon: Truck, title: "Nationwide delivery", text: "All 64 districts with COD" },
  { icon: ShieldCheck, title: "Official warranty", text: "Genuine channel products" },
  { icon: Headphones, title: "Human support", text: brand.hours.compact },
];

const ladder = [
  { icon: Medal, label: "Silver" },
  { icon: Crown, label: "Gold" },
  { icon: Sparkles, label: "Platinum" },
  { icon: Gem, label: "Diamond" },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="container-page py-6">
      <div className="auth-pop mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-[0_20px_60px_-30px_rgba(11,18,36,0.35)] lg:grid-cols-[0.9fr_1.1fr]">
        <div className="auth-gradient relative hidden flex-col justify-between overflow-hidden bg-[linear-gradient(130deg,#0b1224_0%,#0a2a6b_45%,#1157ff_82%,#f2591c_140%)] p-7 text-white lg:flex">
          <div className="auth-orb pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
          <div className="auth-orb-slow pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
              backgroundSize: "30px 30px",
            }}
          />

          <div className="auth-anim relative">
            <Logo dark compact />
          </div>

          <div className="auth-anim auth-anim-delay-1 relative">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200">DigitalMart BD</p>
            <h2 className="mt-2 font-display text-[26px] font-extrabold leading-tight tracking-tight">
              <span className="welcome-shimmer">Your next upgrade starts here.</span>
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-white/60">
              Save your wishlist, compare specs and track every order in one place.
            </p>
            <ul className="mt-5 space-y-3">
              {perks.map((perk, index) => (
                <li
                  key={perk.title}
                  className={
                    index === 0
                      ? "auth-anim auth-anim-delay-1 flex items-start gap-2.5"
                      : index === 1
                        ? "auth-anim auth-anim-delay-2 flex items-start gap-2.5"
                        : "auth-anim auth-anim-delay-3 flex items-start gap-2.5"
                  }
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-brand-200">
                    <perk.icon size={15} />
                  </span>
                  <span>
                    <span className="block text-[11.5px] font-bold">{perk.title}</span>
                    <span className="block text-[10px] text-white/50">{perk.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="auth-anim auth-anim-delay-3 relative mt-6 rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-white/50">Membership ladder</p>
            <div className="mt-2 flex items-center justify-between gap-1">
              {ladder.map((step, index) => (
                <span key={step.label} className="flex flex-1 items-center gap-1">
                  <span className="flex flex-col items-center gap-1">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white/80">
                      <step.icon size={13} />
                    </span>
                    <span className="text-[9px] font-semibold text-white/55">{step.label}</span>
                  </span>
                  {index < ladder.length - 1 && (
                    <span className="mb-3 h-px flex-1 bg-gradient-to-r from-white/30 to-white/10" />
                  )}
                </span>
              ))}
            </div>
            <p className="mt-1 text-[9.5px] leading-relaxed text-white/40">
              Tiers upgrade automatically from your orders and reward points.
            </p>
          </div>

          <p className="auth-anim auth-anim-delay-2 relative mt-4 flex items-center gap-1.5 text-[10px] text-white/45">
            <CheckCircle2 size={12} className="text-emerald-300" /> 100% authentic products only
          </p>
        </div>

        <div className="relative p-6 sm:p-8">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(90deg,#1157ff,#f2591c,#1157ff)] bg-[length:200%_100%] auth-gradient" />
          <h1 className="auth-anim font-display text-[24px] font-extrabold tracking-tight text-ink-900">{title}</h1>
          <p className="auth-anim auth-anim-delay-1 mt-1 text-[12px] text-ink-500">{subtitle}</p>
          <div className="auth-anim auth-anim-delay-2 mt-5">{children}</div>
          <div className="auth-anim auth-anim-delay-3 mt-4 text-center text-[11px] text-ink-500">{footer}</div>
          <p className="mt-5 text-center text-[9.5px] leading-relaxed text-ink-400">
            By continuing you agree to our{" "}
            <Link href="/terms" className="font-semibold text-ink-500 underline hover:text-brand-600">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy-policy" className="font-semibold text-ink-500 underline hover:text-brand-600">
              privacy policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
