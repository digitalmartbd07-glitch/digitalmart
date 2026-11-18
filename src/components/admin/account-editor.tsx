"use client";

import { useState, type FormEvent } from "react";
import { Check, Info, KeyRound, ShieldCheck, Trash2, User, UserPlus } from "lucide-react";
import { AdminCard, AdminInput } from "./ui";
import { getCurrentUser, getUsers, saveUsers, type AdminRole, type AdminUser } from "@/lib/admin-auth";
import { cn } from "@/lib/utils";

const ROLE_LABEL: Record<AdminRole, string> = { admin: "Admin", editor: "Editor" };

export function AccountEditor() {
  const [users, setUsers] = useState<AdminUser[]>(() => getUsers());
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [addUsername, setAddUsername] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [addRole, setAddRole] = useState<AdminRole>("editor");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  const current = getCurrentUser() ?? users[0];

  const commit = (next: AdminUser[]) => {
    setUsers(next);
    saveUsers(next);
  };

  const changePassword = (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSaved("");
    if (currentPassword !== current.password) {
      setError("Your current password is incorrect.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    commit(users.map((user) => (user.username === current.username ? { ...user, password: newPassword } : user)));
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setSaved("Password updated. Use it next time you sign in.");
  };

  const addUser = (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSaved("");
    const username = addUsername.trim();
    if (username.length < 3) {
      setError("Username must be at least 3 characters long.");
      return;
    }
    if (users.some((user) => user.username === username)) {
      setError(`“${username}” is already taken.`);
      return;
    }
    if (addPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    commit([...users, { username, password: addPassword, role: addRole }]);
    setAddUsername("");
    setAddPassword("");
    setAddRole("editor");
    setSaved(`User “${username}” added as ${ROLE_LABEL[addRole]}.`);
  };

  const changeRole = (username: string, role: AdminRole) => {
    setError("");
    setSaved("");
    if (role !== "admin" && users.filter((user) => user.role === "admin").length === 1) {
      const target = users.find((user) => user.username === username);
      if (target?.role === "admin") {
        setError("Keep at least one Admin account.");
        return;
      }
    }
    commit(users.map((user) => (user.username === username ? { ...user, role } : user)));
    setSaved(`“${username}” is now ${ROLE_LABEL[role]}.`);
  };

  const removeUser = (username: string) => {
    setError("");
    setSaved("");
    if (username === current.username) {
      setError("You cannot delete the account you are signed in with.");
      return;
    }
    const target = users.find((user) => user.username === username);
    if (target?.role === "admin" && users.filter((user) => user.role === "admin").length === 1) {
      setError("Keep at least one Admin account.");
      return;
    }
    if (!window.confirm(`Delete user “${username}”? They will lose dashboard access immediately.`)) return;
    commit(users.filter((user) => user.username !== username));
    setSaved(`User “${username}” deleted.`);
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
          Signed in as {current.username} · {ROLE_LABEL[current.role]}
        </span>
      </div>

      <AdminCard
        title="Your sign-in"
        description={`Username ${current.username} · role ${ROLE_LABEL[current.role]}. Use the fields below to rotate your password.`}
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
                placeholder="Min. 6 characters"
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
            <button type="submit" className="btn btn-primary flex items-center gap-1.5">
              <KeyRound size={13} /> Update password
            </button>
          </div>
        </form>
      </AdminCard>

      <AdminCard
        title="Admin users"
        description={`${users.length} user${users.length === 1 ? "" : "s"} · ${users.filter((user) => user.role === "admin").length} admin${users.filter((user) => user.role === "admin").length === 1 ? "" : "s"}`}
      >
        <div className="space-y-2">
          {users.map((user) => (
            <div
              key={user.username}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-100 bg-white px-3 py-2.5"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-[12px] font-extrabold text-white">
                {user.username.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-bold text-ink-900">
                  {user.username}
                  {user.username === current.username && <span className="ml-1.5 text-[10px] font-semibold text-ink-400">(you)</span>}
                </p>
                <p className="text-[10.5px] text-ink-400">{ROLE_LABEL[user.role]}</p>
              </div>
              <select
                value={user.role}
                onChange={(event) => changeRole(user.username, event.target.value as AdminRole)}
                aria-label={`Role for ${user.username}`}
                className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-[11.5px] font-semibold text-ink-700"
              >
                <option value="admin">Admin</option>
                <option value="editor">Editor</option>
              </select>
              <button
                type="button"
                aria-label={`Delete ${user.username}`}
                onClick={() => removeUser(user.username)}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={addUser} className="mt-4 rounded-xl border border-dashed border-ink-200 bg-ink-50/40 p-3.5">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-500">
            <UserPlus size={13} className="text-brand-600" /> Add a user
          </p>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <AdminInput label="Username" value={addUsername} onChange={setAddUsername} placeholder="e.g. rafid" />
            <AdminInput label="Password" value={addPassword} onChange={setAddPassword} placeholder="Min. 6 characters" />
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
          <button type="submit" className="btn btn-primary mt-3 flex items-center gap-1.5">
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
          Demo-mode security: accounts are kept in this browser&apos;s local storage and are not shared with visitors. A
          server-side login arrives with the database phase.
        </span>
      </p>
    </div>
  );
}
