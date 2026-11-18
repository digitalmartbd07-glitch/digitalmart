import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminArea } from "@/components/admin/admin-area";

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Admin dashboard",
    template: "%s | DigitalMart admin",
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminArea>{children}</AdminArea>
    </Suspense>
  );
}
