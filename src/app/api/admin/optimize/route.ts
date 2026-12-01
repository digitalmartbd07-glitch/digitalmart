import { optimizeMedia, restoreMedia, scanMedia } from "@/lib/server/media-optimizer";
import { requireStaff } from "@/lib/server/auth";

export async function GET() {
  try {
    await requireStaff();
  } catch {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    return Response.json(await scanMedia(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "scan_failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  try {
    await requireStaff();
  } catch {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: { action?: string; quality?: number } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }
  try {
    if (body.action === "restore") {
      return Response.json(await restoreMedia(), { headers: { "Cache-Control": "no-store" } });
    }
    const summary = await optimizeMedia({ quality: body.quality });
    return Response.json({ ...summary, scan: await scanMedia() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "optimize_failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
