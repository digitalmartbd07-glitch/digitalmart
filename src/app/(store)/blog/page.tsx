import type { Metadata } from "next";
import { BlogList } from "@/components/content/blog-views";

export const metadata: Metadata = {
  title: "Journal",
  description: "Buying guides, product advice and store news from the DigitalMart BD team.",
};

export default function BlogPage() {
  return <BlogList />;
}
