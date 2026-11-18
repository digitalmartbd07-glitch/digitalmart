import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Store settings",
};

export default function AdminSettingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
