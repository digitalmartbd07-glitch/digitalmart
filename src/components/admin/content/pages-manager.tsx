"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, FileText, Globe2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useContent } from "@/components/content-provider";
import { contentId, slugifyContent, type SitePage } from "@/lib/content";
import { AdminCard, AdminInput } from "../ui";
import { RichTextEditor } from "../products/rich-text-editor";
import { cn } from "@/lib/utils";

function emptyPage(): SitePage {
  return {
    id: contentId("page"),
    title: "",
    slug: "",
    excerpt: "",
    contentHtml: "",
    published: false,
    updatedAt: "",
  };
}

export function PagesManager() {
  const { mounted, pages, savePage, deletePage } = useContent();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<SitePage | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (page) =>
        page.title.toLowerCase().includes(q) ||
        page.slug.includes(q) ||
        (page.route ?? "").toLowerCase().includes(q)
    );
  }, [pages, query]);

  const sitePages = filtered.filter((page) => page.route);
  const customPages = filtered.filter((page) => !page.route);

  const patch = (partial: Partial<SitePage>) => setDraft((previous) => (previous ? { ...previous, ...partial } : previous));

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) {
      window.alert("Page title is required.");
      return;
    }
    const slug = draft.slug.trim() || slugifyContent(draft.title);
    savePage({ ...draft, slug, updatedAt: new Date().toISOString().slice(0, 10) });
    setDraft(null);
  };

  const pageRow = (page: SitePage, builtIn: boolean) => {
    const url = builtIn ? page.route || "/" : `/page/${page.slug}`;
    return (
      <div key={page.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-100 bg-white px-3 py-2.5">
        {builtIn ? <Globe2 size={15} className="text-brand-500" /> : <FileText size={15} className="text-ink-400" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-bold text-ink-900">{page.title || "Untitled page"}</p>
          <p className="text-[10.5px] text-ink-400">
            {url} · {page.updatedAt || "not saved yet"}
          </p>
        </div>
        <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase", page.published ? "bg-emerald-50 text-emerald-600" : "bg-ink-100 text-ink-400")}>
          {page.published ? "Published" : "Draft"}
        </span>
        {page.published && (
          <Link href={url} target="_blank" aria-label={`View ${page.title}`} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-brand-700">
            <ExternalLink size={14} />
          </Link>
        )}
        <button type="button" aria-label={`Edit ${page.title}`} onClick={() => setDraft(page)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
          <Pencil size={14} />
        </button>
        <button
          type="button"
          aria-label={`Delete ${page.title}`}
          onClick={() => {
            if (
              window.confirm(
                builtIn
                  ? `Remove “${page.title}” from the pages list? The website route ${url} stays live with its default content.`
                  : `Delete “${page.title}”?`
              )
            ) {
              deletePage(page.id);
            }
          }}
          className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 size={14} />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Pages</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Every website page lives here — About, Contact, FAQ, policy pages and your own pages. Edit the Bangla or
            English text, then press <strong>Save page</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative block w-52">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pages…" className="field h-9 w-full py-0 pl-9 text-[12.5px]" />
          </label>
          <button
            type="button"
            onClick={() => setDraft(emptyPage())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white"
          >
            <Plus size={13} /> New page
          </button>
        </div>
      </div>

      {draft && (
        <AdminCard
          title={draft.title ? `Editing: ${draft.title}` : "New page"}
          description={
            draft.route
              ? `Built-in website page (${draft.route}). Change the heading and Bangla content, then press Save page.`
              : "Title, URL, summary, body and publish state."
          }
          action={
            <div className="flex items-center gap-2">
              <button type="button" onClick={save} className="rounded-lg bg-brand-700 px-3 py-1.5 text-[11.5px] font-bold text-white">
                Save page
              </button>
              <button type="button" onClick={() => setDraft(null)} aria-label="Close editor" className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100">
                <X size={14} />
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Page title *" value={draft.title} onChange={(title) => patch({ title, ...(draft.slug ? {} : { slug: slugifyContent(title) }) })} />
              {draft.route ? (
                <div>
                  <span className="text-[11px] font-semibold text-ink-600">Page URL</span>
                  <div className="mt-1 flex h-9 items-center rounded-lg border border-ink-100 bg-ink-50 px-3 text-[12px] font-semibold text-ink-700">
                    {draft.route}
                  </div>
                  <span className="mt-1 block text-[10.5px] text-ink-400">Built-in page — URL stays fixed.</span>
                </div>
              ) : (
                <AdminInput label="Slug (URL)" value={draft.slug} onChange={(slug) => patch({ slug: slugifyContent(slug) })} hint={`/page/${draft.slug || "auto-from-title"}`} />
              )}
            </div>
            <AdminInput label="Short summary" value={draft.excerpt} onChange={(excerpt) => patch({ excerpt })} />
            <RichTextEditor label="Page content" value={draft.contentHtml} onChange={(contentHtml) => patch({ contentHtml })} tall />
            <div className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5">
              <span className="text-[12px] font-semibold text-ink-700">Published on the website</span>
              <button
                type="button"
                role="switch"
                aria-checked={draft.published}
                onClick={() => patch({ published: !draft.published })}
                className={cn("relative h-6 w-11 rounded-full transition", draft.published ? "bg-emerald-500" : "bg-ink-200")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", draft.published ? "left-[22px]" : "left-0.5")} />
              </button>
            </div>
          </div>
        </AdminCard>
      )}

      <AdminCard
        title="Site pages"
        description={`${pages.filter((page) => page.route).length} built-in website pages · edit titles and content here`}
        action={<span className="text-[10.5px] text-ink-400">Changes appear after Save page</span>}
      >
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-12 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {sitePages.map((page) => pageRow(page, true))}
            {sitePages.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500">
                {query.trim() ? `No site pages match “${query}”.` : "No built-in pages found."}
              </p>
            )}
          </div>
        )}
      </AdminCard>

      <AdminCard
        title="Custom pages"
        description={`${pages.filter((page) => !page.route).length} pages · ${pages.filter((page) => !page.route && page.published).length} published`}
      >
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1].map((index) => (
              <div key={index} className="h-12 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {customPages.map((page) => pageRow(page, false))}
            {customPages.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500">
                {query.trim() ? `No custom pages match “${query}”.` : "No custom pages yet — create your first page."}
              </p>
            )}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
