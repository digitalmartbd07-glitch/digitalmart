import { requireAdmin, requireStaff } from "@/lib/server/auth";
import { jsonError, jsonOk, readJson } from "@/lib/server/http";
import { saveSeoSnapshot, seoPerformance } from "@/lib/server/seo-performance";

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
    fallbackFrom.setDate(fallbackFrom.getDate() - 29);
    fallbackFrom.setHours(0, 0, 0, 0);

    let from = parseDate(url.searchParams.get("from"), fallbackFrom, "start");
    let to = parseDate(url.searchParams.get("to"), now, "end");
    if (from > to) [from, to] = [to, from];

    const performance = await seoPerformance({ from, to, origin: url.origin });
    return jsonOk({ ...performance });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await readJson<{ action?: string; snapshot?: unknown }>(request);
    if (body.action !== "save-snapshot") return jsonOk({ ok: false });
    const snapshots = await saveSeoSnapshot(body.snapshot);
    return jsonOk({ snapshots });
  } catch (error) {
    return jsonError(error);
  }
}
