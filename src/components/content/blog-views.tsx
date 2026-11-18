"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, UserRound } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { useContent } from "@/components/content-provider";
import { formatContentDate } from "@/lib/content";
import { sanitizeHtml } from "@/lib/sanitize";

function CoverImage({ src, alt, priority }: { src: string; alt: string; priority?: boolean }) {
  if (!src) {
    return <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_20%_0%,#123a8a_0%,#0a1630_55%,#070c18_100%)]" />;
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      unoptimized={!src.startsWith("/")}
      sizes="(max-width: 768px) 100vw, 33vw"
      className="object-cover transition duration-500 group-hover:scale-[1.03]"
    />
  );
}

export function BlogList() {
  const { posts, mounted } = useContent();
  const published = [...posts].filter((post) => post.published).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHeader
        eyebrow="Journal"
        title="Buying guides & store news"
        description="Practical advice on laptops, components and desk setups, written by the team that builds and services them."
        items={[{ label: "Journal" }]}
      />

      <div className="container-page py-8">
        {!mounted ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-72 animate-pulse rounded-2xl border border-ink-100 bg-white" />
            ))}
          </div>
        ) : published.length === 0 ? (
          <div className="surface p-10 text-center">
            <p className="font-display text-[18px] font-bold text-ink-900">No posts published yet</p>
            <p className="mt-1 text-[12.5px] text-ink-500">New guides and store updates will appear here.</p>
            <Link href="/products" className="btn btn-primary mt-5">
              Browse products
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {published.map((post, index) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-ink-100">
                    <CoverImage src={post.cover} alt={post.title} priority={index === 0} />
                    {post.tags[0] && (
                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-brand-700 backdrop-blur">
                        {post.tags[0]}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center gap-3 text-[10.5px] text-ink-400">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={11} /> {formatContentDate(post.date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <UserRound size={11} /> {post.author}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-[15px] font-bold leading-snug text-ink-900 transition group-hover:text-brand-700">
                      {post.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-ink-500">{post.excerpt}</p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[11.5px] font-bold text-brand-600">
                      Read article
                      <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

export function BlogPostView({ slug }: { slug: string }) {
  const { posts, mounted } = useContent();
  const post = posts.find((item) => item.slug === slug);

  if (!mounted) {
    return (
      <div className="container-page animate-pulse py-10">
        <div className="h-6 w-64 rounded bg-ink-100" />
        <div className="mt-4 h-64 rounded-2xl border border-ink-100 bg-white" />
      </div>
    );
  }

  if (!post || !post.published) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-600">Journal</p>
        <h1 className="mt-2 font-display text-[26px] font-extrabold text-ink-900">Article not found</h1>
        <p className="mt-2 text-[12.5px] text-ink-500">This post may have been unpublished or removed.</p>
        <Link href="/blog" className="btn btn-primary mt-6">
          All articles
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Journal"
        title={post.title}
        description={post.excerpt}
        items={[{ label: "Journal", href: "/blog" }, { label: post.title }]}
      />

      <div className="container-page py-8">
        <article className="mx-auto max-w-3xl">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-ink-100">
            <CoverImage src={post.cover} alt={post.title} priority />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={13} /> {formatContentDate(post.date)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UserRound size={13} /> {post.author}
            </span>
            {post.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-brand-700">
                {tag}
              </span>
            ))}
          </div>

          <div
            className="rich-content mt-6 rounded-2xl border border-ink-100 bg-white p-5 sm:p-7"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.contentHtml) }}
          />

          <div className="mt-6">
            <Link href="/blog" className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-600 hover:text-brand-700">
              <ArrowLeft size={13} /> Back to journal
            </Link>
          </div>
        </article>
      </div>
    </>
  );
}
