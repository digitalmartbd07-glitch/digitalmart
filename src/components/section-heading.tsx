import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { HeadingAlign } from "@/lib/content";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel = "View all",
  light = false,
  align = "left",
  color,
  underline = false,
  fontSize,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  light?: boolean;
  align?: HeadingAlign;
  color?: string;
  underline?: boolean;
  /** Title size in px; homepage titles stay at 50px or larger on tablet and desktop. */
  fontSize?: number;
  className?: string;
}) {
  const centered = align === "center";
  const right = align === "right";
  const titleColor = color?.trim() || undefined;
  const titleStyle =
    titleColor || fontSize
      ? {
          ...(titleColor ? { color: titleColor } : {}),
          ...(fontSize ? { fontSize: `clamp(30px, 6.5vw, ${fontSize}px)`, lineHeight: 1.05 } : {}),
        }
      : undefined;

  return (
    <div
      className={cn(
        "mb-4 flex gap-3",
        centered ? "flex-col items-center text-center" : right ? "flex-col items-end text-right" : "flex-wrap items-end justify-between",
        className
      )}
    >
      <div className={cn("min-w-0", centered && "mx-auto flex flex-col items-center", right && "flex flex-col items-end")}>
        {eyebrow && (
          <p
            className={cn(
              "mb-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.16em] ring-1",
              light
                ? "bg-white/10 text-brand-200 ring-white/15"
                : "bg-[#fff4ed] text-[#e4430f] ring-[#fda674]/50"
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", light ? "bg-brand-300" : "bg-[#ef4a23]")} />
            {eyebrow}
          </p>
        )}
        <h2
          style={titleStyle}
          className={cn(
            "font-display text-[21px] font-extrabold tracking-tight sm:text-[24px]",
            light ? "text-white" : "text-ink-900"
          )}
        >
          {title}
        </h2>
        {underline && (
          <span
            aria-hidden
            className="mt-2 block h-[3px] w-11 rounded-full"
            style={{
              background: titleColor
                ? `linear-gradient(90deg, ${titleColor}, ${titleColor}33)`
                : "linear-gradient(90deg, #ef4a23, #ffb27a)",
            }}
          />
        )}
        {description && (
          <p className={cn("mt-1.5 max-w-2xl text-[12px] leading-relaxed", centered && "mx-auto", light ? "text-white/55" : "text-ink-500")}>
            {description}
          </p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className={cn(
            "group inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11.5px] font-semibold transition",
            light
              ? "border-white/15 text-white/80 hover:border-white/40 hover:text-white"
              : "border-ink-200 bg-white text-ink-600 hover:border-[#fda674] hover:bg-[#fff8f4] hover:text-[#bd330b]"
          )}
        >
          {linkLabel}
          <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
