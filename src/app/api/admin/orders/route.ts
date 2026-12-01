import { requireStaff } from "@/lib/server/auth";
import { listOrdersAdmin } from "@/lib/server/orders";
import { cleanString, jsonError, jsonOk } from "@/lib/server/http";

export async function GET(request: Request) {
  try {
    await requireStaff();
    const url = new URL(request.url);
    const status = cleanString(url.searchParams.get("status"), 30);
    const q = cleanString(url.searchParams.get("q"), 80);
    const page = Math.max(Number(url.searchParams.get("page") ?? 1) || 1, 1);
    const limit = 50;
    const fromRaw = cleanString(url.searchParams.get("from"), 20);
    const toRaw = cleanString(url.searchParams.get("to"), 20);
    const from = /^\d{4}-\d{2}-\d{2}$/.test(fromRaw) ? new Date(`${fromRaw}T00:00:00`) : undefined;
    const to = /^\d{4}-\d{2}-\d{2}$/.test(toRaw) ? new Date(`${toRaw}T23:59:59.999`) : undefined;
    const { orders, total } = await listOrdersAdmin({ status, q, limit, skip: (page - 1) * limit, from, to });
    return jsonOk({ orders, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
  } catch (error) {
    return jsonError(error);
  }
}
