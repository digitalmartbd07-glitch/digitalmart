"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { useContent } from "@/components/content-provider";
import { formatContentDate } from "@/lib/content";
import { sanitizeHtml } from "@/lib/sanitize";
import { cn } from "@/lib/utils";

export function ManagedPageView({
  route,
  eyebrow,
  fallbackTitle,
  fallbackDescription,
  showUpdated = false,
  children,
}: {
  route: string;
  eyebrow?: string;
  fallbackTitle: string;
  fallbackDescription?: string;
  showUpdated?: boolean;
  children?: ReactNode;
}) {
  const { pages, mounted } = useContent();
  const page = pages.find((item) => item.route === route);
  const title = page?.title || fallbackTitle;
  const description = page?.excerpt || fallbackDescription;

  if (mounted && page && !page.published) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-600">পেজ প্রকাশিত নয়</p>
        <h1 className="mt-2 font-display text-[26px] font-extrabold text-ink-900">এই পেজটি এখন প্রকাশিত নয়</h1>
        <p className="mt-2 text-[12.5px] text-ink-500">
          অ্যাডমিন প্যানেলের Pages থেকে প্রকাশ করলে পেজটি আবার দেখা যাবে।
        </p>
        <Link href="/" className="btn btn-primary mt-6">
          হোমপেজে ফিরুন
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} items={[{ label: title }]} />
      <div className="container-page space-y-6 py-10">
        <article className="surface p-6 sm:p-9">
          {showUpdated && page?.updatedAt && (
            <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-400">
              সর্বশেষ হালনাগাদ · {formatContentDate(page.updatedAt)}
            </p>
          )}
          <div
            className={cn("rich-content", showUpdated && "mt-3")}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(page?.contentHtml ?? "") }}
          />
        </article>
        {children}
      </div>
    </>
  );
}
