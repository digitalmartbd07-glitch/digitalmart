import type { Metadata } from "next";
import { PointsDashboard } from "@/components/admin/report-dashboards";

export const metadata: Metadata = {
  title: "Reward points",
};

export default function PointsPage() {
  return <PointsDashboard />;
}
