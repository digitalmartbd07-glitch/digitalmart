import type { Metadata } from "next";
import { AccountSidebar } from "@/components/account/account-sidebar";

export const metadata: Metadata = {
  title: "My account",
  description: "Your DigitalMart BD orders, saved addresses, wishlist and comparisons.",
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-4 lg:py-6">
      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <AccountSidebar />
        <div>{children}</div>
      </div>
    </div>
  );
}
