import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationsManager } from "@/components/admin/notifications-manager";

export const metadata: Metadata = {
  title: "Notifications",
};

export const instant = false;

export default function AdminNotificationsPage() {
  return (
    <Suspense fallback={null}>
      <NotificationsManager />
    </Suspense>
  );
}
