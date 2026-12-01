"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, Eraser, Loader2, Mail, MailWarning, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { AdminCard } from "./ui";
import { apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type MailState = "sent" | "failed" | "pending" | "pending_config" | "none";
type NotificationType =
  | "login"
  | "register"
  | "order"
  | "order-status"
  | "review"
  | "question"
  | "contact"
  | "password-reset"
  | "security";

type NotificationItem = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
  customer: { name: string; email: string; phone: string } | null;
  adminMail: { status: MailState; recipients: string[]; error: string | null; sentAt: string | null };
  customerMail: { status: MailState; email: string; error: string | null; sentAt: string | null } | null;
};

type MailSummary = {
  configured: boolean;
  source: "env" | "database" | "none";
  recipients: string[];
  host: string;
  port: number;
  secure: boolean;
  user: string;
  fromName: string;
  fromEmail: string;
  hasPassword: boolean;
};

const TYPE_LABELS: Record<NotificationType, string> = {
  login: "Sign-in",
  register: "New account",
  order: "Order",
  "order-status": "Order update",
  review: "Review",
  question: "Question",
  contact: "Enquiry",
  "password-reset": "Password reset",
  security: "Security alert",
};

const TYPE_TONES: Record<NotificationType, string> = {
  login: "bg-slate-100 text-slate-600 ring-slate-200",
  register: "bg-sky-50 text-sky-700 ring-sky-200",
  order: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "order-status": "bg-indigo-50 text-indigo-700 ring-indigo-200",
  review: "bg-amber-50 text-amber-700 ring-amber-200",
  question: "bg-violet-50 text-violet-700 ring-violet-200",
  contact: "bg-rose-50 text-rose-700 ring-rose-200",
  "password-reset": "bg-violet-50 text-violet-700 ring-violet-200",
  security: "bg-red-50 text-red-700 ring-red-200",
};

const MAIL_STATE: Record<MailState, { label: string; tone: string }> = {
  sent: { label: "Sent", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  failed: { label: "Failed", tone: "bg-red-50 text-red-700 ring-red-200" },
  pending: { label: "Sending", tone: "bg-slate-100 text-slate-600 ring-slate-200" },
  pending_config: { label: "Not configured", tone: "bg-amber-50 text-amber-700 ring-amber-200" },
  none: { label: "None", tone: "bg-slate-100 text-slate-500 ring-slate-200" },
};

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const emptyForm = {
  host: "smtp.gmail.com",
  port: "465",
  secure: true,
  user: "",
  pass: "",
  fromName: "DigitalMart BD",
  fromEmail: "",
  recipients: "admin@digitalmartbd.com, digitalmartbd07@gmail.com",
};

export function NotificationsManager() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [total, setTotal] = useState(0);
  const [mail, setMail] = useState<MailSummary | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [resending, setResending] = useState<string | null>(null);
  const [cleaning, setCleaning] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const formSeeded = useRef(false);
  const autoPruned = useRef(false);

  const load = useCallback(async (mode: "all" | "unread" = filter) => {
    setError("");
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (mode === "unread") params.set("unread", "1");
      const body = await apiFetch<{ notifications: NotificationItem[]; unread: number; total: number; mail: MailSummary }>(
        `/api/admin/notifications?${params.toString()}`
      );
      setItems(body.notifications);
      setUnread(body.unread);
      setTotal(body.total);
      setMail(body.mail);
      if (!formSeeded.current) {
        formSeeded.current = true;
        setForm({
          host: body.mail.host || "smtp.gmail.com",
          port: String(body.mail.port || 465),
          secure: body.mail.secure,
          user: body.mail.user,
          pass: "",
          fromName: body.mail.fromName || "DigitalMart BD",
          fromEmail: body.mail.fromEmail,
          recipients: body.mail.recipients.join(", "),
        });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- refetch when the filter changes
    void load(filter);
  }, [load, filter]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(filter);
    }, 45_000);
    return () => window.clearInterval(timer);
  }, [load, filter]);

  // Old sign-in duplicates from before the 6-hour bundling are cleared once per visit.
  useEffect(() => {
    if (autoPruned.current) return;
    autoPruned.current = true;
    void (async () => {
      try {
        const body = await apiFetch<{ removed: number }>("/api/admin/notifications", {
          method: "PATCH",
          body: JSON.stringify({ action: "prune-logins" }),
        });
        if (body.removed > 0) {
          setNotice(`Removed ${body.removed} old duplicate sign-in alert(s).`);
          await load(filter);
        }
      } catch {
        // Best effort — the manual button below still works.
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  const markAll = async () => {
    try {
      const body = await apiFetch<{ updated: number; unread: number }>("/api/admin/notifications", {
        method: "PATCH",
        body: JSON.stringify({ all: true }),
      });
      setUnread(body.unread);
      setItems((entries) => entries.map((entry) => ({ ...entry, read: true })));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not mark notifications as read.");
    }
  };

  const openItem = (item: NotificationItem) => {
    if (item.read) return;
    void apiFetch<{ unread: number }>("/api/admin/notifications", {
      method: "PATCH",
      body: JSON.stringify({ ids: [item.id] }),
    })
      .then((body) => {
        setUnread(body.unread);
        setItems((entries) => entries.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)));
      })
      .catch(() => undefined);
  };

  const resend = async (item: NotificationItem) => {
    setResending(item.id);
    setNotice("");
    try {
      await apiFetch<{ resent: boolean }>("/api/admin/notifications", {
        method: "PATCH",
        body: JSON.stringify({ action: "resend", id: item.id }),
      });
      setNotice(`Email delivery retried for "${item.title}".`);
      await load(filter);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not resend this notification.");
    } finally {
      setResending(null);
    }
  };

  const cleanDuplicates = async () => {
    if (!window.confirm("Remove older duplicate sign-in alerts? The newest alert per account per day is kept.")) return;
    setCleaning(true);
    setError("");
    setNotice("");
    try {
      const body = await apiFetch<{ removed: number }>("/api/admin/notifications", {
        method: "PATCH",
        body: JSON.stringify({ action: "prune-logins" }),
      });
      setNotice(body.removed ? `Removed ${body.removed} duplicate sign-in alert(s).` : "No duplicate sign-in alerts found.");
      await load(filter);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not clean duplicate alerts.");
    } finally {
      setCleaning(false);
    }
  };

  const saveMail = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const body = await apiFetch<{ mail: MailSummary }>("/api/admin/mail-settings", {
        method: "POST",
        body: JSON.stringify({
          host: form.host,
          port: form.port,
          secure: form.secure,
          user: form.user,
          pass: form.pass,
          fromName: form.fromName,
          fromEmail: form.fromEmail,
          recipients: form.recipients.split(/[,;\s]+/).filter(Boolean),
        }),
      });
      setMail(body.mail);
      setForm((current) => ({ ...current, pass: "" }));
      setNotice("Mail settings saved. Send a test email to confirm delivery.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save mail settings.");
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    setError("");
    setNotice("");
    try {
      const body = await apiFetch<{ result: { ok: boolean; error?: string; recipients: string[] } }>(
        "/api/admin/mail-settings/test",
        { method: "POST" }
      );
      if (body.result.ok) {
        setNotice(`Test email sent to ${body.result.recipients.join(", ")}.`);
      } else {
        setError(body.result.error ?? "Test email failed.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Test email failed.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Alerts</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Notifications</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Every sign-in, sign-up, order, status change, review and question lands here. Once SMTP is configured, the
            same events are emailed to the admin addresses and customers get their own order emails.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-ink-100 px-3 py-2 text-[11px] font-bold text-ink-600">
            {unread} unread · {total} total
          </span>
          <button
            type="button"
            onClick={() => void cleanDuplicates()}
            disabled={cleaning}
            title="Keep the newest sign-in alert per account per day and remove older duplicates"
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-40"
          >
            {cleaning ? <Loader2 size={12} className="animate-spin" /> : <Eraser size={12} />}
            Clean duplicates
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] font-semibold text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11.5px] font-semibold text-emerald-700">
          {notice}
        </p>
      )}

      <AdminCard
        title="Email delivery"
        description="Used for admin alerts and customer order emails. Gmail needs an app password (Google Account → Security → App passwords), not the normal password."
        action={
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold ring-1",
              mail?.configured
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-amber-50 text-amber-700 ring-amber-200"
            )}
          >
            {mail?.configured ? <ShieldCheck size={12} /> : <MailWarning size={12} />}
            {mail?.configured ? `On (${mail.source})` : "Not configured"}
          </span>
        }
      >
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">SMTP host</span>
            <input
              value={form.host}
              onChange={(event) => setForm({ ...form, host: event.target.value })}
              placeholder="smtp.gmail.com"
              className="field h-9 py-0 text-[12.5px]"
            />
          </label>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Port</span>
              <input
                value={form.port}
                onChange={(event) => setForm({ ...form, port: event.target.value })}
                placeholder="465"
                className="field h-9 py-0 text-[12.5px]"
              />
            </label>
            <label className="mt-6 inline-flex h-9 items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 text-[11.5px] font-semibold text-ink-600">
              <input
                type="checkbox"
                checked={form.secure}
                onChange={(event) => setForm({ ...form, secure: event.target.checked })}
              />
              SSL/TLS
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
              SMTP username
            </span>
            <input
              value={form.user}
              onChange={(event) => setForm({ ...form, user: event.target.value })}
              placeholder="digitalmartbd07@gmail.com"
              autoComplete="off"
              className="field h-9 py-0 text-[12.5px]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
              SMTP password {mail?.hasPassword ? "· saved" : ""}
            </span>
            <input
              type="password"
              value={form.pass}
              onChange={(event) => setForm({ ...form, pass: event.target.value })}
              placeholder={mail?.hasPassword ? "Leave blank to keep the saved password" : "Gmail app password"}
              autoComplete="new-password"
              className="field h-9 py-0 text-[12.5px]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">From name</span>
            <input
              value={form.fromName}
              onChange={(event) => setForm({ ...form, fromName: event.target.value })}
              className="field h-9 py-0 text-[12.5px]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">From email</span>
            <input
              value={form.fromEmail}
              onChange={(event) => setForm({ ...form, fromEmail: event.target.value })}
              placeholder="digitalmartbd07@gmail.com"
              className="field h-9 py-0 text-[12.5px]"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
              Admin notification recipients
            </span>
            <input
              value={form.recipients}
              onChange={(event) => setForm({ ...form, recipients: event.target.value })}
              placeholder="admin@digitalmartbd.com, digitalmartbd07@gmail.com"
              className="field h-9 py-0 text-[12.5px]"
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void saveMail()}
            disabled={saving}
            className="btn btn-primary inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Mail size={13} />}
            {saving ? "Saving…" : "Save mail settings"}
          </button>
          <button
            type="button"
            onClick={() => void sendTest()}
            disabled={testing || !mail?.configured}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 py-2 text-[12px] font-semibold text-ink-700 transition hover:border-brand-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {testing ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            {testing ? "Sending…" : "Send test email"}
          </button>
          <p className="text-[10.5px] text-ink-400">
            Settings are stored server-side (password never leaves the server). Env vars SMTP_HOST / SMTP_USER / SMTP_PASS
            override these when present.
          </p>
        </div>
      </AdminCard>

      <AdminCard
        title="Activity feed"
        description="Newest first. Repeat sign-ins from the same account are bundled into one alert per 6 hours. Email status shows whether the admin alert (and customer copy, where applicable) left the server."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-ink-200 bg-white p-0.5">
              {(["all", "unread"] as const).map((entry) => (
                <button
                  key={entry}
                  type="button"
                  onClick={() => setFilter(entry)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize",
                    filter === entry ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-700"
                  )}
                >
                  {entry}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void markAll()}
              disabled={unread === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 disabled:opacity-40"
            >
              <CheckCheck size={12} /> Mark all read
            </button>
            <button
              type="button"
              onClick={() => void load(filter)}
              aria-label="Refresh notifications"
              className="grid h-8 w-8 place-items-center rounded-lg border border-ink-200 bg-white text-ink-500 transition hover:border-brand-300 hover:text-brand-600"
            >
              <RefreshCw size={12} className={cn(loading && "animate-spin")} />
            </button>
          </div>
        }
      >
        {loading ? (
          <p className="flex items-center gap-2 py-8 text-[12px] text-ink-400">
            <Loader2 size={14} className="animate-spin" /> Loading notifications…
          </p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <Bell size={26} className="text-ink-300" />
            <p className="text-[12.5px] font-semibold text-ink-600">No notifications here yet.</p>
            <p className="text-[11px] text-ink-400">
              Sign-ins, orders, reviews and questions will show up as soon as customers act.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((item) => {
              const adminState = MAIL_STATE[item.adminMail.status] ?? MAIL_STATE.pending;
              const customerState = item.customerMail ? MAIL_STATE[item.customerMail.status] ?? MAIL_STATE.pending : null;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "rounded-xl border bg-white px-3.5 py-3",
                    item.read ? "border-ink-100" : "border-brand-200/70 bg-brand-50/20"
                  )}
                >
                  <div className="flex flex-wrap items-start gap-2.5">
                    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold ring-1", TYPE_TONES[item.type])}>
                      {TYPE_LABELS[item.type]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-bold text-ink-900">{item.title}</p>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-500">{item.message}</p>
                      <p className="mt-1 text-[10.5px] text-ink-400">
                        {formatDate(item.createdAt)}
                        {item.customer?.email ? ` · ${item.customer.email}` : ""}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold ring-1", adminState.tone)}>
                          Admin email: {adminState.label}
                        </span>
                        {item.customerMail && customerState && (
                          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold ring-1", customerState.tone)}>
                            Customer email: {customerState.label}
                          </span>
                        )}
                      </div>
                      {(item.adminMail.error || item.customerMail?.error) && (
                        <p className="mt-1 text-[10px] text-red-500">
                          {item.adminMail.error ?? item.customerMail?.error}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      {item.link && (
                        <a
                          href={item.link}
                          onClick={() => openItem(item)}
                          className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-600"
                        >
                          Open
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void resend(item)}
                        disabled={resending === item.id}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-ink-400 transition hover:text-brand-600 disabled:opacity-50"
                      >
                        {resending === item.id ? <Loader2 size={10} className="animate-spin" /> : <Send size={10} />}
                        Resend email
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
