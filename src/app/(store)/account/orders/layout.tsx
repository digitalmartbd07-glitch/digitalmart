import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My orders",
  description: "Track deliveries and download invoices for your DigitalMart BD orders.",
  robots: { index: false, follow: false },
};

export default function AccountOrdersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
