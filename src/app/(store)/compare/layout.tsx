import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare products",
  description: "Compare specifications of laptops, desktops, monitors and components side by side.",
  robots: { index: false, follow: true },
};

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
