"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Newspaper, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useContent } from "@/components/content-provider";
import { contentId, slugifyContent, type BlogPost } from "@/lib/content";
import { AdminCard, AdminInput } from "../ui";
import { RichTextEditor } from "../products/rich-text-editor";
import { cn } from "@/lib/utils";

function emptyPost(): BlogPost {
  return {
    id: contentId("post"),
    title: "",
    slug: "",
    excerpt: "",
    contentHtml: "",
    cover: "/images/hero/laptop-hero.png",
    author: "DigitalMart team",
    tags: [],
    published: false,
    date: "",
  };
}

export function PostsManager() {
  const { mounted, posts, savePost, deletePost } = useContent();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<BlogPost | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) => post.title.toLowerCase().includes(q) || post.slug.includes(q) || post.tags.some((tag) => tag.includes(q)));
  }, [posts, query]);

  const patch = (partial: Partial<BlogPost>) => setDraft((previous) => (previous ? { ...previous, ...partial } : previous));

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) {
      window.alert("Post title is required.");
      return;
    }
    savePost({
      ...draft,
      slug: draft.slug.trim() || slugifyContent(draft.title),
      date: draft.date || new Date().toISOString().slice(0, 10),
    });
    setDraft(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Posts / blog</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Publish buying guides and store news. Published posts appear at <code>/blog</code>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative block w-52">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search posts…" className="field h-9 w-full py-0 pl-9 text-[12.5px]" />
          </label>
          <button type="button" onClick={() => setDraft(emptyPost())} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white">
            <Plus size={13} /> New post
          </button>
        </div>
      </div>

      {draft && (
        <AdminCard
          title={draft.title ? `Editing: ${draft.title}` : "New post"}
          description="Headline, cover, body, tags and publish state."
          action={
            <div className="flex items-center gap-2">
              <button type="button" onClick={save} className="rounded-lg bg-brand-700 px-3 py-1.5 text-[11.5px] font-bold text-white">
                Save post
              </button>
              <button type="button" onClick={() => setDraft(null)} aria-label="Close editor" className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100">
                <X size={14} />
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput label="Post title *" value={draft.title} onChange={(title) => patch({ title, ...(draft.slug ? {} : { slug: slugifyContent(title) }) })} />
              <AdminInput label="Slug (URL)" value={draft.slug} onChange={(slug) => patch({ slug: slugifyContent(slug) })} hint={`/blog/${draft.slug || "auto-from-title"}`} />
              <AdminInput label="Author" value={draft.author} onChange={(author) => patch({ author })} />
              <AdminInput label="Date" value={draft.date} onChange={(date) => patch({ date })} placeholder="YYYY-MM-DD" />
              <AdminInput label="Tags (comma separated)" value={draft.tags.join(", ")} onChange={(value) => patch({ tags: value.split(",").map((tag) => tag.trim()).filter(Boolean) })} />
              <AdminInput label="Cover image URL" value={draft.cover} onChange={(cover) => patch({ cover })} />
            </div>
            <AdminInput label="Excerpt" value={draft.excerpt} onChange={(excerpt) => patch({ excerpt })} />
            <RichTextEditor label="Post body" value={draft.contentHtml} onChange={(contentHtml) => patch({ contentHtml })} tall />
            <div className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5">
              <span className="text-[12px] font-semibold text-ink-700">Published on the blog</span>
              <button type="button" role="switch" aria-checked={draft.published} onClick={() => patch({ published: !draft.published })} className={cn("relative h-6 w-11 rounded-full transition", draft.published ? "bg-emerald-500" : "bg-ink-200")}>
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", draft.published ? "left-[22px]" : "left-0.5")} />
              </button>
            </div>
          </div>
        </AdminCard>
      )}

      <AdminCard title="All posts" description={`${posts.length} posts · ${posts.filter((post) => post.published).length} published`}>
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-12 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((post) => (
              <div key={post.id} className="flex flex-wrap items-center gap-2.5 rounded-xl border border-ink-100 bg-white px-3 py-2.5">
                <Newspaper size={15} className="text-ink-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-bold text-ink-900">{post.title || "Untitled post"}</p>
                  <p className="truncate text-[10.5px] text-ink-400">
                    /blog/{post.slug} · {post.date || "no date"} · {post.author}
                    {post.tags.length > 0 && ` · ${post.tags.join(", ")}`}
                  </p>
                </div>
                <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase", post.published ? "bg-emerald-50 text-emerald-600" : "bg-ink-100 text-ink-400")}>
                  {post.published ? "Published" : "Draft"}
                </span>
                {post.published && (
                  <Link href={`/blog/${post.slug}`} target="_blank" aria-label={`View ${post.title}`} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-brand-700">
                    <ExternalLink size={14} />
                  </Link>
                )}
                <button type="button" aria-label={`Edit ${post.title}`} onClick={() => setDraft(post)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${post.title}`}
                  onClick={() => {
                    if (window.confirm(`Delete “${post.title}”?`)) deletePost(post.id);
                  }}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500">
                {query.trim() ? `No posts match “${query}”.` : "No posts yet — write your first article."}
              </p>
            )}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
