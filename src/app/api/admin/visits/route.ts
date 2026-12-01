import { requireStaff } from "@/lib/server/auth";
import { jsonError, jsonOk } from "@/lib/server/http";
import { visitOverview, type VisitGranularity } from "@/lib/server/visits";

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
    const granularity: VisitGranularity = param === "week" || param === "month" ? param : "day";

    const overview = await visitOverview({ from, to, granularity });
    return jsonOk({ range: { from: from.toISOString(), to: to.toISOString(), granularity }, ...overview });
  } catch (error) {
    return jsonError(error);
  }
}
