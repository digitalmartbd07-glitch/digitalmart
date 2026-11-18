"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AdminShell } from "./admin-shell";
import { AuthGuard } from "./auth-guard";

export function AdminArea({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin/login";

  return (
    <AuthGuard>
      {isLoginPage ? <div className="admin-theme min-h-screen bg-ink-50">{children}</div> : <AdminShell>{children}</AdminShell>}
    </AuthGuard>
  );
}
