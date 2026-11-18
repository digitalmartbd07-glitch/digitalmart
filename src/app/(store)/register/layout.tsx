import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a DigitalMart BD account for faster checkout and order tracking.",
  robots: { index: false, follow: true },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
