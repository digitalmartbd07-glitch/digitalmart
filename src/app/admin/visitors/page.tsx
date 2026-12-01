import type { Metadata } from "next";
import { VisitorsDashboard } from "@/components/admin/report-dashboards";

export const metadata: Metadata = {
  title: "Visitors",
};

export default function VisitorsPage() {
  return <VisitorsDashboard />;
}
