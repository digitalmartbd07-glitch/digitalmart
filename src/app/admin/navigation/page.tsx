import type { Metadata } from "next";
import { NavigationEditor } from "@/components/admin/navigation-editor";

export const metadata: Metadata = {
  title: "Menu links",
};

export default function AdminNavigationPage() {
  return <NavigationEditor />;
}
