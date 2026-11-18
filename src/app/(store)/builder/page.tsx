import type { Metadata } from "next";
import { BuilderStudio } from "@/components/builder/builder-studio";

export const metadata: Metadata = {
  title: "PC & CCTV builder — build your own computer",
  description:
    "Pick every PC component with live pricing, socket and memory compatibility checks, estimated wattage and add the complete build to your cart. Also plan an analog or IP CCTV camera package.",
  alternates: { canonical: "/builder" },
  openGraph: {
    title: "PC & CCTV builder — build your own computer | DigitalMart BD",
    description:
      "Choose CPU, motherboard, RAM, storage, GPU and more with automatic compatibility. Plan analog or IP CCTV packages with cameras, recorders and accessories.",
  },
};

export default function BuilderPage() {
  return <BuilderStudio />;
}
