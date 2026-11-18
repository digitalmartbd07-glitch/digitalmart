import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel = "View all",
  light = false,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        {eyebrow && (
          <p
            className={cn(
              "mb-1 text-[10px] font-bold uppercase tracking-[0.18em]",
              light ? "text-brand-300" : "text-brand-600"
            )}
          >
            {eyebrow}
          </p>
        )}
        <h2
          className={cn(
            "font-display text-[20px] font-extrabold tracking-tight sm:text-[23px]",
            light ? "text-white" : "text-ink-900"
          )}
        >
          {title}
        </h2>
        {description && (
          <p className={cn("mt-1 max-w-2xl text-[12px] leading-relaxed", light ? "text-white/55" : "text-ink-500")}>
            {description}
          </p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className={cn(
            "group inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11.5px] font-semibold transition",
            light
              ? "border-white/15 text-white/80 hover:border-white/40 hover:text-white"
              : "border-ink-200 bg-white text-ink-600 hover:border-brand-300 hover:text-brand-700"
          )}
        >
          {linkLabel}
          <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
