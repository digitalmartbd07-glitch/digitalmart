import type { Metadata } from "next";
import { QuestionsManager } from "@/components/admin/content/moderation";

export const metadata: Metadata = {
  title: "Customer questions",
};

export default function AdminQuestionsPage() {
  return <QuestionsManager />;
}
