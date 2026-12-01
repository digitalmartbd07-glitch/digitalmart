"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Save, UserRound } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { useAuth } from "@/components/auth-provider";
import { apiFetch } from "@/lib/api-client";

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "", area: "" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill from the resolved session
      setForm({
        name: user.name,
        phone: user.phone,
        address: user.address ?? "",
        city: user.city ?? "",
        area: user.area ?? "",
      });
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div className="h-48 animate-pulse rounded-2xl bg-ink-100" />;
  }

  const setField = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }));
    setMessage("");
    setError("");
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await updateProfile(form);
      setMessage("Profile updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save the profile.");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    try {
      await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify(passwords),
      });
      setPasswords({ currentPassword: "", newPassword: "" });
      setPasswordMessage("Password changed successfully.");
    } catch (passwordChangeError) {
      setPasswordError(passwordChangeError instanceof Error ? passwordChangeError.message : "Could not change the password.");
    }
  };

  return (
    <>
      <Breadcrumbs items={[{ label: "My account", href: "/account" }, { label: "Profile" }]} />
      <div className="mt-3">
        <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">Profile &amp; security</h1>
        <p className="mt-1 text-[12px] text-ink-500">Keep your contact details up to date for smooth deliveries.</p>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="rounded-2xl border border-ink-100 bg-white p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-400">
            <UserRound size={13} /> Account details
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[10.5px] font-semibold text-ink-500">Full name</label>
              <input value={form.name} onChange={setField("name")} className="field" required />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-ink-500">Mobile number</label>
              <input value={form.phone} onChange={setField("phone")} className="field" inputMode="numeric" required />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-ink-500">Email (login)</label>
              <input value={user.email} className="field bg-ink-50 text-ink-500" disabled />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[10.5px] font-semibold text-ink-500">Delivery address</label>
              <input value={form.address} onChange={setField("address")} className="field" placeholder="House, road, area" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-ink-500">City / district</label>
              <input value={form.city} onChange={setField("city")} className="field" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-ink-500">Area</label>
              <input value={form.area} onChange={setField("area")} className="field" />
            </div>
          </div>
          {error && <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[10.5px] font-semibold text-red-700">{error}</p>}
          {message && <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[10.5px] font-semibold text-emerald-700">{message}</p>}
          <div className="mt-3 flex items-center justify-between">
            <Link href="/account" className="text-[10.5px] font-semibold text-ink-500 hover:underline">
              Back to account
            </Link>
            <button type="submit" disabled={saving} className="btn btn-primary h-9 text-[11px] disabled:opacity-70">
              <Save size={13} /> {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>

        <form onSubmit={changePassword} className="h-fit rounded-2xl border border-ink-100 bg-white p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-400">
            <KeyRound size={13} /> Change password
          </p>
          <div className="mt-3 space-y-2.5">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-ink-500">Current password</label>
              <input
                type="password"
                value={passwords.currentPassword}
                onChange={(event) => setPasswords((previous) => ({ ...previous, currentPassword: event.target.value }))}
                className="field"
                autoComplete="current-password"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-ink-500">New password</label>
              <input
                type="password"
                value={passwords.newPassword}
                onChange={(event) => setPasswords((previous) => ({ ...previous, newPassword: event.target.value }))}
                className="field"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                required
              />
            </div>
          </div>
          {passwordError && <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[10.5px] font-semibold text-red-700">{passwordError}</p>}
          {passwordMessage && <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[10.5px] font-semibold text-emerald-700">{passwordMessage}</p>}
          <button type="submit" className="btn btn-primary mt-3 h-9 w-full text-[11px]">
            Update password
          </button>
        </form>
      </div>
    </>
  );
}
