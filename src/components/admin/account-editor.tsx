"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Info, KeyRound, Loader2, ShieldCheck, Trash2, User, UserPlus } from "lucide-react";
import { AdminCard, AdminInput } from "./ui";
import { useAuth } from "@/components/auth-provider";
import { apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type AdminRole = "admin" | "editor";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  status: "active" | "blocked";
  createdAt: string;
};

const ROLE_LABEL: Record<AdminRole, string> = { admin: "Admin", editor: "Editor" };

export function AccountEditor() {
  const { user } = useAuth();
  const [users, setUsers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [addRole, setAddRole] = useState<AdminRole>("editor");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const body = await apiFetch<{ users: TeamMember[] }>("/api/admin/users");
      setUsers(body.users);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load team members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch of team members
    void load();
  }, [load]);

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSaved("");
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSaved("Password updated. Use it next time you sign in.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the password.");
    } finally {
      setBusy(false);
    }
  };

  const addUser = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSaved("");
    setBusy(true);
    try {
      await apiFetch<{ id: string }>("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({ name: addName, email: addEmail, password: addPassword, role: addRole }),
      });
      await load();
      setSaved(`Team member “${addName.trim()}” added as ${ROLE_LABEL[addRole]}.`);
      setAddName("");
      setAddEmail("");
      setAddPassword("");
      setAddRole("editor");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add the team member.");
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (member: TeamMember, role: AdminRole) => {
    setError("");
    setSaved("");
    try {
      await apiFetch("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ id: member.id, role }),
      });
      setUsers((entries) => entries.map((entry) => (entry.id === member.id ? { ...entry, role } : entry)));
      setSaved(`“${member.name}” is now ${ROLE_LABEL[role]}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not change the role.");
    }
  };

  const removeUser = async (member: TeamMember) => {
    setError("");
    setSaved("");
    if (!window.confirm(`Delete user “${member.name}”? They will lose dashboard access immediately.`)) return;
    try {
      await apiFetch(`/api/admin/users?id=${encodeURIComponent(member.id)}`, { method: "DELETE" });
      setUsers((entries) => entries.filter((entry) => entry.id !== member.id));
      setSaved(`User “${member.name}” deleted.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the user.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Admin account</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Account &amp; security</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Manage who can sign in to the dashboard. <strong>Admin</strong> gets every section; <strong>Editor</strong> can work with
            products and content but cannot touch store settings, speed tools or user accounts.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-800 ring-1 ring-brand-100">
          <User size={12} />
          Signed in as {user?.name ?? "staff"} · {ROLE_LABEL[(user?.role as AdminRole) ?? "editor"]}
        </span>
      </div>

      <AdminCard
        title="Your sign-in"
        description={`${user?.email ?? ""} · role ${ROLE_LABEL[(user?.role as AdminRole) ?? "editor"]}. Use the fields below to rotate your password.`}
      >
        <form onSubmit={changePassword} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Current password</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="field h-9 py-0 text-[12.5px]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">New password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Min. 8 characters"
                autoComplete="new-password"
                className="field h-9 py-0 text-[12.5px]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Confirm new password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat it"
                autoComplete="new-password"
                className="field h-9 py-0 text-[12.5px]"
              />
            </label>
          </div>
          <div className="flex items-center gap-2">
            <button type="submit" disabled={busy} className="btn btn-primary flex items-center gap-1.5 disabled:opacity-60">
              <KeyRound size={13} /> Update password
            </button>
          </div>
        </form>
      </AdminCard>

      <AdminCard
        title="Admin users"
        description={`${users.length} user${users.length === 1 ? "" : "s"} · ${users.filter((entry) => entry.role === "admin").length} admin${users.filter((entry) => entry.role === "admin").length === 1 ? "" : "s"}`}
      >
        {loading ? (
          <p className="flex items-center gap-2 py-4 text-[12px] text-ink-400">
            <Loader2 size={14} className="animate-spin" /> Loading team members…
          </p>
        ) : (
          <div className="space-y-2">
            {users.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-100 bg-white px-3 py-2.5"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-[12px] font-extrabold text-white">
                  {member.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-bold text-ink-900">
                    {member.name}
                    {member.id === user?.id && <span className="ml-1.5 text-[10px] font-semibold text-ink-400">(you)</span>}
                  </p>
                  <p className="truncate text-[10.5px] text-ink-400">
                    {member.email} · {ROLE_LABEL[member.role]}
                  </p>
                </div>
                <select
                  value={member.role}
                  onChange={(event) => void changeRole(member, event.target.value as AdminRole)}
                  disabled={member.id === user?.id}
                  aria-label={`Role for ${member.name}`}
                  className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-[11.5px] font-semibold text-ink-700 disabled:opacity-50"
                >
                  <option value="admin">Admin</option>
                  <option value="editor">Editor</option>
                </select>
                <button
                  type="button"
                  aria-label={`Delete ${member.name}`}
                  disabled={member.id === user?.id}
                  onClick={() => void removeUser(member)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={addUser} className="mt-4 rounded-xl border border-dashed border-ink-200 bg-ink-50/40 p-3.5">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-500">
            <UserPlus size={13} className="text-brand-600" /> Add a user
          </p>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <AdminInput label="Full name" value={addName} onChange={setAddName} placeholder="e.g. Rafid Hasan" />
            <AdminInput label="Email address" value={addEmail} onChange={setAddEmail} placeholder="name@digitalmartbd.com" />
            <AdminInput label="Password" value={addPassword} onChange={setAddPassword} placeholder="Min. 8 characters" />
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Role</span>
              <select
                value={addRole}
                onChange={(event) => setAddRole(event.target.value as AdminRole)}
                className="field h-9 py-0 text-[12.5px]"
              >
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
              </select>
            </label>
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary mt-3 flex items-center gap-1.5 disabled:opacity-60">
            <UserPlus size={13} /> Add user
          </button>
        </form>
      </AdminCard>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] font-semibold text-red-700">{error}</p>
      )}
      {saved && (
        <p
          className={cn(
            "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11.5px] font-semibold",
            "border-emerald-200 bg-emerald-50 text-emerald-700"
          )}
        >
          <Check size={13} /> {saved}
        </p>
      )}

      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-400">
        <Info size={13} className="mt-0.5 shrink-0" />
        <span>
          <ShieldCheck size={11} className="mr-0.5 inline text-emerald-500" />
          Staff accounts are stored securely on the server with hashed passwords. New accounts can sign in immediately at
          /admin/login; deleted or demoted users lose access on their next request.
        </span>
      </p>
    </div>
  );
}
