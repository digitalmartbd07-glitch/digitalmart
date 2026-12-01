import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveChatManager } from "@/components/admin/live-chat-manager";

export const metadata: Metadata = {
  title: "Live chat",
};

export const instant = false;

export default function AdminLiveChatPage() {
  return (
    <Suspense fallback={null}>
      <LiveChatManager />
    </Suspense>
  );
}
