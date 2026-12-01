import nodemailer from "nodemailer";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import { brand } from "@/lib/brand";

export const DEFAULT_NOTIFY_EMAILS = ["admin@digitalmartbd.com", "digitalmartbd07@gmail.com"];

export type MailConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  recipients: string[];
  source: "env" | "database";
};

export type MailSettingsDoc = {
  _id: "mail";
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  recipients: string[];
  updatedAt: Date;
};

export type MailSettingsSummary = {
  source: "env" | "database" | "none";
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  fromName: string;
  fromEmail: string;
  recipients: string[];
  hasPassword: boolean;
  updatedAt: string | null;
};

const clean = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export function normalizeRecipients(input: unknown): string[] {
  const list = Array.isArray(input) ? input : typeof input === "string" ? input.split(/[,;\s]+/) : [];
  const unique = new Set<string>();
  for (const entry of list) {
    const value = clean(entry).toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) unique.add(value);
  }
  return [...unique];
}

export function envMailConfig(): MailConfig | null {
  const host = clean(process.env.SMTP_HOST);
  const user = clean(process.env.SMTP_USER);
  const pass = process.env.SMTP_PASS ?? "";
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT ?? 465) || 465;
  const secure = (process.env.SMTP_SECURE ?? (port === 465 ? "true" : "false")).toLowerCase() !== "false";
  const recipients = normalizeRecipients(process.env.NOTIFY_EMAILS ?? DEFAULT_NOTIFY_EMAILS);
  return {
    host,
    port,
    secure,
    user,
    pass,
    fromName: clean(process.env.MAIL_FROM_NAME) || brand.name,
    fromEmail: clean(process.env.MAIL_FROM_EMAIL) || user,
    recipients: recipients.length ? recipients : [...DEFAULT_NOTIFY_EMAILS],
    source: "env",
  };
}

export async function getMailConfig(): Promise<MailConfig | null> {
  const env = envMailConfig();
  if (env) return env;
  const db = await getDb();
  if (!db) return null;
  const doc = await db.collection<MailSettingsDoc>(COLLECTIONS.mailSettings).findOne({ _id: "mail" });
  if (!doc || !doc.host || !doc.user || !doc.pass) return null;
  return {
    host: doc.host,
    port: Number(doc.port) || 465,
    secure: doc.secure !== false,
    user: doc.user,
    pass: doc.pass,
    fromName: doc.fromName || brand.name,
    fromEmail: doc.fromEmail || doc.user,
    recipients: normalizeRecipients(doc.recipients).length ? normalizeRecipients(doc.recipients) : [...DEFAULT_NOTIFY_EMAILS],
    source: "database",
  };
}

export async function getMailSettingsSummary(): Promise<MailSettingsSummary> {
  const env = envMailConfig();
  if (env) {
    return {
      source: "env",
      configured: true,
      host: env.host,
      port: env.port,
      secure: env.secure,
      user: env.user,
      fromName: env.fromName,
      fromEmail: env.fromEmail,
      recipients: env.recipients,
      hasPassword: true,
      updatedAt: null,
    };
  }
  const db = await getDb();
  const doc = db
    ? await db.collection<MailSettingsDoc>(COLLECTIONS.mailSettings).findOne({ _id: "mail" })
    : null;
  if (!doc) {
    return {
      source: "none",
      configured: false,
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: "",
      fromName: brand.name,
      fromEmail: "",
      recipients: [...DEFAULT_NOTIFY_EMAILS],
      hasPassword: false,
      updatedAt: null,
    };
  }
  return {
    source: "database",
    configured: Boolean(doc.host && doc.user && doc.pass),
    host: doc.host ?? "",
    port: Number(doc.port) || 465,
    secure: doc.secure !== false,
    user: doc.user ?? "",
    fromName: doc.fromName || brand.name,
    fromEmail: doc.fromEmail || doc.user || "",
    recipients: normalizeRecipients(doc.recipients).length
      ? normalizeRecipients(doc.recipients)
      : [...DEFAULT_NOTIFY_EMAILS],
    hasPassword: Boolean(doc.pass),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export async function saveMailSettings(input: {
  host?: string;
  port?: number | string;
  secure?: boolean;
  user?: string;
  pass?: string;
  fromName?: string;
  fromEmail?: string;
  recipients?: unknown;
}): Promise<MailSettingsSummary> {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured.");
  const existing = await db.collection<MailSettingsDoc>(COLLECTIONS.mailSettings).findOne({ _id: "mail" });
  const host = clean(input.host) || existing?.host || "";
  const user = clean(input.user) || existing?.user || "";
  const typedPass = clean(input.pass);
  const pass = typedPass || existing?.pass || "";
  const recipients = normalizeRecipients(input.recipients);
  const doc: MailSettingsDoc = {
    _id: "mail",
    host,
    port: Number(input.port) || existing?.port || 465,
    secure: input.secure ?? existing?.secure ?? true,
    user,
    pass,
    fromName: clean(input.fromName) || existing?.fromName || brand.name,
    fromEmail: clean(input.fromEmail) || existing?.fromEmail || user,
    recipients: recipients.length ? recipients : [...DEFAULT_NOTIFY_EMAILS],
    updatedAt: new Date(),
  };
  await db.collection<MailSettingsDoc>(COLLECTIONS.mailSettings).replaceOne({ _id: "mail" }, doc, { upsert: true });
  return getMailSettingsSummary();
}

export async function getNotifyRecipients(): Promise<string[]> {
  const config = await getMailConfig();
  if (config) return config.recipients;
  const summary = await getMailSettingsSummary();
  return summary.recipients.length ? summary.recipients : [...DEFAULT_NOTIFY_EMAILS];
}

type SendInput = {
  to: string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
};

export type SendResult = { ok: boolean; error?: string };

export async function sendMail(input: SendInput): Promise<SendResult> {
  const config = await getMailConfig();
  if (!config) return { ok: false, error: "Email is not configured yet." };
  const recipients = input.to.filter(Boolean);
  if (!recipients.length) return { ok: false, error: "No recipient address." };
  try {
    const transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 12_000,
      greetingTimeout: 12_000,
      socketTimeout: 20_000,
    });
    await transport.sendMail({
      from: `"${config.fromName}" <${config.fromEmail || config.user}>`,
      to: recipients.join(", "),
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: input.replyTo,
    });
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown mail error.";
    console.error("[mail]", message);
    return { ok: false, error: message };
  }
}

export async function sendTestMail(): Promise<{ ok: boolean; error?: string; recipients: string[] }> {
  const config = await getMailConfig();
  const summary = await getMailSettingsSummary();
  if (!config) {
    return { ok: false, error: "Email is not configured yet. Add SMTP details below and save.", recipients: summary.recipients };
  }
  const result = await sendMail({
    to: config.recipients,
    subject: `[${brand.name}] Test email`,
    html: emailLayout({
      heading: "Email delivery is working",
      intro: `This test email was sent from the ${brand.name} admin panel. Order updates, sign-ins, reviews and customer questions will now arrive at this address.`,
      rows: [
        ["Server", `${config.host}:${config.port}`],
        ["Sender", `${config.fromName} <${config.fromEmail || config.user}>`],
        ["Sent at", new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })],
      ],
    }),
  });
  return { ...result, recipients: config.recipients };
}

export const esc = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const money = (value: number) =>
  `৳${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0)}`;

export function emailLayout(opts: {
  heading: string;
  intro: string;
  rows?: [string, string][];
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  footerNote?: string;
}): string {
  const rows = (opts.rows ?? [])
    .map(
      ([label, value]) => `<tr>
        <td style="padding:7px 0;color:#64748b;font-size:13px;width:150px;vertical-align:top">${esc(label)}</td>
        <td style="padding:7px 0;color:#16202e;font-size:13px;font-weight:600">${esc(value)}</td>
      </tr>`
    )
    .join("");
  const cta = opts.ctaLabel && opts.ctaHref
    ? `<a href="${esc(opts.ctaHref)}" style="display:inline-block;margin-top:18px;padding:11px 22px;border-radius:8px;background:#ef4a23;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none">${esc(opts.ctaLabel)}</a>`
    : "";
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f4f6fa;font-family:'Segoe UI',Arial,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fa;padding:24px 12px">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e6eaf0">
            <tr>
              <td style="background:#0b1a2a;padding:18px 26px">
                <span style="font-size:19px;font-weight:800;letter-spacing:0.04em;color:#ffffff">DIGITALMART <span style="color:#ef4a23">BD</span></span>
                <span style="float:right;font-size:11px;color:#9fb0c3;padding-top:5px">${esc(brand.supportPhone)}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 26px 8px">
                <h1 style="margin:0 0 10px;font-size:19px;line-height:1.3;color:#0b1a2a">${esc(opts.heading)}</h1>
                <p style="margin:0 0 14px;font-size:13px;line-height:1.65;color:#475569">${esc(opts.intro)}</p>
                ${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #eef1f5">${rows}</table>` : ""}
                ${opts.body ?? ""}
                ${cta}
              </td>
            </tr>
            <tr>
              <td style="padding:22px 26px 24px">
                <p style="margin:0;font-size:11px;line-height:1.7;color:#94a3b8">
                  ${esc(opts.footerNote ?? `You are receiving this email because of activity on ${brand.name}.`)}<br />
                  ${esc(brand.name)} · ${esc(brand.address.oneLine)}<br />
                  Support: ${esc(brand.supportPhone)} · ${esc(brand.supportEmail)}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
