import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogPostView } from "@/components/content/blog-views";
import { getContentState } from "@/lib/server/content-store";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const content = await getContentState().catch(() => null);
  const post = content?.posts.find((entry) => entry.slug === slug && entry.published);
  if (!post) return { title: "Journal article" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      images: post.cover ? [post.cover] : undefined,
    },
  };
}

async function BlogPostContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BlogPostView slug={slug} />;
}

function BlogPostSkeleton() {
  return (
    <div className="container-page animate-pulse py-10">
      <div className="h-6 w-64 rounded bg-ink-100" />
      <div className="mt-4 h-64 rounded-2xl border border-ink-100 bg-white" />
    </div>
  );
}

export default function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<BlogPostSkeleton />}>
      <BlogPostContent params={params} />
    </Suspense>
  );
}
