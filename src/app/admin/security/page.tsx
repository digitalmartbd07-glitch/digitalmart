import type { Metadata } from "next";
import { SecurityDashboard } from "@/components/admin/report-dashboards";

export const metadata: Metadata = {
  title: "Security",
};

export default function SecurityPage() {
  return <SecurityDashboard />;
}
