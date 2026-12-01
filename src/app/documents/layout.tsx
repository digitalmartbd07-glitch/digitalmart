import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "Order documents",
  robots: { index: false, follow: false },
};

export default function DocumentsLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#f4f6fa] print:bg-white">{children}</div>;
}
