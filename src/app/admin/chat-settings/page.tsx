import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatSettingsEditor } from "@/components/admin/chat-settings-editor";

export const metadata: Metadata = {
  title: "Live chat settings",
};

export const instant = false;

export default function AdminChatSettingsPage() {
  return (
    <Suspense fallback={null}>
      <ChatSettingsEditor />
    </Suspense>
  );
}
