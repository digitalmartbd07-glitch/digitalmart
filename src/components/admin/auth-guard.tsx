"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { canAccessPath, getSession } from "@/lib/admin-auth";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    const session = getSession();
    if (!isLoginPage && !session) {
      router.replace("/admin/login");
      return;
    }
    if (!isLoginPage && session && !canAccessPath(session.role, pathname)) {
      router.replace("/admin");
      return;
    }
    if (isLoginPage && session) {
      router.replace("/admin");
    }
  }, [isLoginPage, pathname, router]);

  return <>{children}</>;
}
