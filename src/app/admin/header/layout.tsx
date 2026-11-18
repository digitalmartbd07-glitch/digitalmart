import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Header & marquee",
};

export default function AdminHeaderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
