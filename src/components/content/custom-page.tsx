"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { useContent } from "@/components/content-provider";
import { formatContentDate } from "@/lib/content";
import { sanitizeHtml } from "@/lib/sanitize";

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function CustomPageView({ slug }: { slug: string }) {
  const { pages, mounted } = useContent();
  const decoded = safeDecode(slug);
  const page = pages.find((item) => item.slug === slug || item.slug === decoded);

  if (!mounted) {
    return (
      <div className="container-page animate-pulse py-10">
        <div className="h-6 w-64 rounded bg-ink-100" />
        <div className="mt-4 h-40 rounded-2xl border border-ink-100 bg-white" />
      </div>
    );
  }

  if (!page || !page.published) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-600">Page not found</p>
        <h1 className="mt-2 font-display text-[26px] font-extrabold text-ink-900">This page is not available</h1>
        <p className="mt-2 text-[12.5px] text-ink-500">It may have been unpublished or removed.</p>
        <Link href="/" className="btn btn-primary mt-6">
          Back to homepage
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Information" title={page.title} description={page.excerpt} items={[{ label: page.title }]} />
      <div className="container-page py-8">
        <article className="surface max-w-4xl p-5 sm:p-8">
          <div className="rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.contentHtml) }} />
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
            <p className="text-[10.5px] text-ink-400">
              Last updated {page.updatedAt ? formatContentDate(page.updatedAt) : "recently"}
            </p>
            <Link href="/" className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-600 hover:text-brand-700">
              <ArrowLeft size={13} /> Back to homepage
            </Link>
          </div>
        </article>
      </div>
    </>
  );
}
