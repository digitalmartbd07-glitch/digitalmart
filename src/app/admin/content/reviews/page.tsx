import type { Metadata } from "next";
import { ReviewsManager } from "@/components/admin/content/moderation";

export const metadata: Metadata = {
  title: "Product reviews",
};

export default function AdminReviewsPage() {
  return <ReviewsManager />;
}
