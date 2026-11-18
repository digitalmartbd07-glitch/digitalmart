import Link from "next/link";
import { CheckCircle2, Headphones, ShieldCheck, Truck } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { brand } from "@/lib/brand";

const perks = [
  { icon: Truck, title: "Nationwide delivery", text: "All 64 districts with COD" },
  { icon: ShieldCheck, title: "Official warranty", text: "Genuine channel products" },
  { icon: Headphones, title: "Human support", text: brand.hours.compact },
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

          <div className="auth-anim relative">
            <Logo dark compact />
          </div>

          <div className="auth-anim auth-anim-delay-1 relative">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200">DigitalMart BD</p>
            <h2 className="mt-2 font-display text-[26px] font-extrabold leading-tight tracking-tight">
              Your next upgrade starts here.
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

          <p className="auth-anim auth-anim-delay-2 relative flex items-center gap-1.5 text-[10px] text-white/45">
            <CheckCircle2 size={12} className="text-emerald-300" /> 100% authentic products only
          </p>
        </div>

        <div className="p-6 sm:p-8">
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
