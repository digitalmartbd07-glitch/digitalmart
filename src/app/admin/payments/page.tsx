import type { Metadata } from "next";
import { PaymentsDashboard } from "@/components/admin/report-dashboards";

export const metadata: Metadata = {
  title: "Payments",
};

export default function PaymentsPage() {
  return <PaymentsDashboard />;
}
