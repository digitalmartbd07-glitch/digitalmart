import type { Metadata } from "next";
import { AccountEditor } from "@/components/admin/account-editor";

export const metadata: Metadata = {
  title: "Account & security",
};

export default function AdminAccountPage() {
  return <AccountEditor />;
}
