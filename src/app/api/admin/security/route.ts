import { requireAdmin, requireStaff } from "@/lib/server/auth";
import { ApiError, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { blockIp, listBlockedIps, securityOverview, unblockIp, type SecurityGranularity } from "@/lib/server/security";

function parseDate(value: string | null, fallback: Date, edge: "start" | "end") {
  if (!value) return fallback;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T${edge === "start" ? "00:00:00" : "23:59:59.999"}`)
    : new Date(value);
  return Number.isFinite(date.getTime()) ? date : fallback;
}

export async function GET(request: Request) {
  try {
    await requireStaff();
    const url = new URL(request.url);
    const now = new Date();
    const fallbackFrom = new Date(now);
    fallbackFrom.setDate(fallbackFrom.getDate() - 6);
    fallbackFrom.setHours(0, 0, 0, 0);

    let from = parseDate(url.searchParams.get("from"), fallbackFrom, "start");
    let to = parseDate(url.searchParams.get("to"), now, "end");
    if (from > to) [from, to] = [to, from];

    const param = url.searchParams.get("granularity");
    const granularity: SecurityGranularity = param === "week" || param === "month" ? param : "day";

    const [overview, blocked] = await Promise.all([
      securityOverview({ from, to, granularity }),
      listBlockedIps(),
    ]);
    return jsonOk({
      range: { from: from.toISOString(), to: to.toISOString(), granularity },
      ...overview,
      blocked,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await readJson<{ action?: string; ip?: string; reason?: string }>(request);
    const ip = typeof body.ip === "string" ? body.ip.trim() : "";
    if (body.action === "block") {
      const entry = await blockIp(ip, body.reason ?? "", admin.email || admin.name || "admin");
      if (!entry) throw new ApiError(400, "Enter a valid IP address (for example 203.0.113.10).");
      return jsonOk({ blocked: entry });
    }
    if (body.action === "unblock") {
      await unblockIp(ip);
      return jsonOk({ unblocked: ip });
    }
    return jsonOk({ ok: false });
  } catch (error) {
    return jsonError(error);
  }
}
