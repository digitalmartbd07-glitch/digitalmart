import type { Metadata } from "next";
import { AnalyticsDashboard } from "@/components/admin/report-dashboards";

export const metadata: Metadata = {
  title: "Analytics",
};

export default function AnalyticsPage() {
  return <AnalyticsDashboard />;
}
