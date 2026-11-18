import type { Metadata } from "next";
import { SpeedDashboard } from "@/components/admin/dashboards";

export const metadata: Metadata = {
  title: "Speed & performance",
};

export default function SpeedPage() {
  return <SpeedDashboard />;
}
