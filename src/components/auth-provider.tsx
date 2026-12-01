"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api-client";
import type { Membership } from "@/lib/tiers";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin" | "editor";
  address?: string;
  city?: string;
  area?: string;
  points?: number;
};

type AuthValue = {
  user: AuthUser | null;
  membership: Membership | null;
  loading: boolean;
  isStaff: boolean;
  refresh: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<{ user: AuthUser; membership: Membership | null }>;
  register: (input: { name: string; email: string; phone: string; password: string }) => Promise<{
    user: AuthUser;
    membership: Membership | null;
  }>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<AuthUser, "name" | "phone" | "address" | "city" | "area">>) => Promise<AuthUser>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const body = await apiFetch<{ user: AuthUser | null; membership: Membership | null }>("/api/auth/me");
      setUser(body.user);
      setMembership(body.membership);
    } catch {
      setUser(null);
      setMembership(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- session is resolved from the server after hydration
    void refresh();
  }, [refresh]);

  const login = useCallback(async (identifier: string, password: string) => {
    const body = await apiFetch<{ user: AuthUser; membership?: Membership | null }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    });
    setUser(body.user);
    setMembership(body.membership ?? null);
    return { user: body.user, membership: body.membership ?? null };
  }, []);

  const register = useCallback(async (input: { name: string; email: string; phone: string; password: string }) => {
    const body = await apiFetch<{ user: AuthUser; membership?: Membership | null }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
    setUser(body.user);
    setMembership(body.membership ?? null);
    return { user: body.user, membership: body.membership ?? null };
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setMembership(null);
    }
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<AuthUser, "name" | "phone" | "address" | "city" | "area">>) => {
      const body = await apiFetch<{ user: AuthUser; membership?: Membership | null }>("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setUser(body.user);
      setMembership(body.membership ?? null);
      return body.user;
    },
    []
  );

  const value = useMemo<AuthValue>(
    () => ({
      user,
      membership,
      loading,
      isStaff: user?.role === "admin" || user?.role === "editor",
      refresh,
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, membership, loading, refresh, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
