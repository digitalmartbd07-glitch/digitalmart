import type { Metadata } from "next";
import { DocumentsManager } from "@/components/admin/documents-manager";

export const metadata: Metadata = {
  title: "Order documents",
};

export const instant = false;

export default function AdminDocumentsPage() {
  return <DocumentsManager />;
}
