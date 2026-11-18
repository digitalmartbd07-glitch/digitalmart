import type { Metadata } from "next";
import { VisitorsDashboard } from "@/components/admin/dashboards";

export const metadata: Metadata = {
  title: "Visitors",
};

export default function VisitorsPage() {
  return <VisitorsDashboard />;
}
