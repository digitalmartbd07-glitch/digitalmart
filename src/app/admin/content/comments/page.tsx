import type { Metadata } from "next";
import { CommentsManager } from "@/components/admin/content/moderation";

export const metadata: Metadata = {
  title: "Comments",
};

export default function AdminCommentsPage() {
  return <CommentsManager />;
}
