"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { canAccessPath, type AdminRole } from "@/lib/admin-auth";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const isLoginPage = pathname === "/admin/login";
  const role = user?.role === "admin" || user?.role === "editor" ? (user.role as AdminRole) : null;

  useEffect(() => {
    if (loading) return;
    if (!isLoginPage && !role) {
      router.replace("/admin/login");
      return;
    }
    if (!isLoginPage && role && !canAccessPath(role, pathname)) {
      router.replace("/admin");
      return;
    }
    if (isLoginPage && role) {
      router.replace("/admin");
    }
  }, [isLoginPage, loading, pathname, role, router]);

  if (loading) {
    return (
      <div className="admin-theme grid min-h-screen place-items-center bg-ink-50">
        <p className="text-[12px] font-semibold text-ink-400">Checking your session…</p>
      </div>
    );
  }

  if (isLoginPage) return role ? null : <>{children}</>;
  if (!role) return null;
  return <>{children}</>;
}
