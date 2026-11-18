import type { Metadata } from "next";
import { TeamManager } from "@/components/admin/content/team-manager";

export const metadata: Metadata = {
  title: "Team members",
};

export default function AdminTeamPage() {
  return <TeamManager />;
}
