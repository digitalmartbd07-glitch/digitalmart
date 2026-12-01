"use client";

import Link from "next/link";
import Image from "next/image";
import { useSiteSettings } from "@/components/site-settings-provider";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  compact = false,
  dark = false,
}: {
  className?: string;
  compact?: boolean;
  dark?: boolean;
}) {
  const { settings } = useSiteSettings();
  const identity = settings.identity;
  const storeName = identity.storeName || "DigitalMart BD";
  const bundledLogo = dark ? "/images/brand/dm-wordmark-light.svg" : "/images/brand/dm-wordmark.png";
  const logoSrc = identity.logoUrl || bundledLogo;

  return (
    <Link href="/" className={cn("group inline-flex flex-col items-start gap-1", className)} aria-label={`${storeName} home`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- admin-supplied or bundled brand wordmark */}
      <img
        src={logoSrc}
        alt={storeName}
        className={cn(
          "w-auto object-contain transition-opacity duration-300 group-hover:opacity-85",
          identity.logoUrl ? "h-[32px] sm:h-10 lg:h-12" : "h-9 sm:h-10 lg:h-12"
        )}
      />
      {!compact && identity.logoUrl && (
        <span
          className={cn(
            "text-[8px] font-semibold uppercase tracking-[0.24em]",
            dark ? "text-white/45" : "text-ink-400"
          )}
        >
          {identity.tagline || "Secure · Smart · Digital"}
        </span>
      )}
    </Link>
  );
}

export function AdminLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center", className)} aria-label="DigitalMart BD admin">
      <Image
        src="/images/brand/dm-wordmark-admin.svg"
        alt="DigitalMart BD"
        width={15801}
        height={3782}
        unoptimized
        className="h-10 w-auto"
      />
    </span>
  );
}

