import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomPageView } from "@/components/content/custom-page";

export const instant = false;

export const metadata: Metadata = {
  title: "Information",
};

async function CustomPageContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CustomPageView slug={slug} />;
}

function CustomPageSkeleton() {
  return (
    <div className="container-page animate-pulse py-10">
      <div className="h-6 w-64 rounded bg-ink-100" />
      <div className="mt-4 h-40 rounded-2xl border border-ink-100 bg-white" />
    </div>
  );
}

export default function CustomContentPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<CustomPageSkeleton />}>
      <CustomPageContent params={params} />
    </Suspense>
  );
}
