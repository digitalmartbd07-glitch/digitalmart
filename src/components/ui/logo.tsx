"use client";

import Image from "next/image";
import Link from "next/link";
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

  return (
    <Link href="/" className={cn("group inline-flex flex-col items-start gap-1", className)} aria-label={`${storeName} home`}>
      {identity.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin-supplied logo (URL or uploaded data URL)
        <img src={identity.logoUrl} alt={storeName} className="h-[32px] w-auto object-contain sm:h-10 lg:h-12" />
      ) : (
        <Image
          src={dark ? "/images/brand/dm-wordmark-dark.svg" : "/images/brand/dm-wordmark.svg"}
          alt=""
          width={13975}
          height={1450}
          unoptimized
          className="h-[36px] w-auto transition-opacity duration-300 group-hover:opacity-85 sm:h-11 lg:h-12"
        />
      )}
      {!compact && (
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
