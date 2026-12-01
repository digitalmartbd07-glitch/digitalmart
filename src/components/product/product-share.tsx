"use client";

import { useEffect, useRef, useState, type SVGProps } from "react";
import { Check, Link2, Mail, MessageCircle, Send } from "lucide-react";
import { cn } from "@/lib/utils";

function FacebookGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z" />
    </svg>
  );
}

function XGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M17.5 3h3l-6.6 7.6L21.8 21h-6l-4.7-6.1L5.6 21h-3l7-8.1L2.4 3h6.2l4.3 5.6L17.5 3zm-1 16.2h1.7L7.1 4.7H5.3l11.2 14.5z" />
    </svg>
  );
}

function LinkedinGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M4.98 3.5A2.5 2.5 0 1 1 5 8.5a2.5 2.5 0 0 1-.02-5zM3 9h4v12H3zM9 9h3.8v1.6h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z" />
    </svg>
  );
}

type ShareTarget = {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  className: string;
  href: (url: string, title: string) => string;
};

const targets: ShareTarget[] = [
  {
    key: "whatsapp",
    label: "Share on WhatsApp",
    icon: MessageCircle,
    className: "bg-[#25d366] hover:bg-[#1eb85a]",
    href: (url, title) => `https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`,
  },
  {
    key: "email",
    label: "Share by email",
    icon: Mail,
    className: "bg-[#ea4335] hover:bg-[#d33426]",
    href: (url, title) => `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`,
  },
  {
    key: "facebook",
    label: "Share on Facebook",
    icon: FacebookGlyph,
    className: "bg-[#1877f2] hover:bg-[#0f66d6]",
    href: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
  {
    key: "x",
    label: "Share on X",
    icon: XGlyph,
    className: "bg-black hover:bg-[#222]",
    href: (url, title) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  },
  {
    key: "telegram",
    label: "Share on Telegram",
    icon: Send,
    className: "bg-[#29a9eb] hover:bg-[#1f95d1]",
    href: (url, title) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  },
  {
    key: "linkedin",
    label: "Share on LinkedIn",
    icon: LinkedinGlyph,
    className: "bg-[#0a66c2] hover:bg-[#0857a5]",
    href: (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  },
];

export function ProductShare({ title, className }: { title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const url = typeof window !== "undefined" ? window.location.href : "";

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      window.prompt("Copy this link:", window.location.href);
      return;
    }
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer,width=640,height=560");

  return (
    <div className={cn("flex flex-wrap items-center gap-2 text-[13px] text-[#666]", className)}>
      <span className="mr-0.5">Share:</span>
      {targets.map((target) => {
        const Icon = target.icon;
        return (
          <button
            key={target.key}
            type="button"
            aria-label={target.label}
            title={target.label}
            onClick={() => open(target.href(url, title))}
            className={cn(
              "grid h-8 w-8 place-items-center rounded-[4px] text-white transition hover:-translate-y-px",
              target.className
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
      <button
        type="button"
        aria-label="Copy link"
        title="Copy link"
        onClick={copy}
        className={cn(
          "grid h-8 w-8 place-items-center rounded-[4px] text-white transition hover:-translate-y-px",
          copied ? "bg-[#16a34a]" : "bg-[#64748b] hover:bg-[#526071]"
        )}
      >
        {copied ? <Check size={14} /> : <Link2 size={14} />}
      </button>
    </div>
  );
}
