import { requireStaff } from "@/lib/server/auth";
import { getMailSettingsSummary } from "@/lib/server/mailer";
import {
  listNotifications,
  markNotificationsRead,
  pruneDuplicateLogins,
  resendNotification,
  unreadNotificationCount,
} from "@/lib/server/notifications";
import { jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function GET(request: Request) {
  try {
    await requireStaff();
    const url = new URL(request.url);
    const unreadOnly = url.searchParams.get("unread") === "1";
    const type = url.searchParams.get("type") ?? "all";
    const limit = Number(url.searchParams.get("limit") ?? 60) || 60;
    const [data, mail] = await Promise.all([
      listNotifications({ unreadOnly, type, limit }),
      getMailSettingsSummary(),
    ]);
    return jsonOk({
      ...data,
      mail: {
        configured: mail.configured,
        source: mail.source,
        recipients: mail.recipients,
        host: mail.host,
        port: mail.port,
        secure: mail.secure,
        user: mail.user,
        fromName: mail.fromName,
        fromEmail: mail.fromEmail,
        hasPassword: mail.hasPassword,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireStaff();
    const body = await readJson<{ action?: string; id?: string; ids?: string[]; all?: boolean }>(request);
    if (body.action === "resend") {
      const ok = await resendNotification(String(body.id ?? ""));
      const unread = await unreadNotificationCount();
      return jsonOk({ resent: ok, unread });
    }
    if (body.action === "prune-logins") {
      const removed = await pruneDuplicateLogins();
      const unread = await unreadNotificationCount();
      return jsonOk({ removed, unread });
    }
    const updated = await markNotificationsRead({ ids: body.ids, all: Boolean(body.all) });
    const unread = await unreadNotificationCount();
    return jsonOk({ updated, unread });
  } catch (error) {
    return jsonError(error);
  }
}
