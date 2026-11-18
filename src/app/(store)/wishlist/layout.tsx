import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Products you saved for later at DigitalMart BD.",
  robots: { index: false, follow: true },
};

export default function WishlistLayout({ children }: { children: React.ReactNode }) {
  return children;
}
