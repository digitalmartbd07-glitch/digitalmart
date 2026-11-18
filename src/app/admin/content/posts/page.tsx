import type { Metadata } from "next";
import { PostsManager } from "@/components/admin/content/posts-manager";

export const metadata: Metadata = {
  title: "Posts & blog",
};

export default function AdminPostsPage() {
  return <PostsManager />;
}
