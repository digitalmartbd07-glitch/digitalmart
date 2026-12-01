import { requireStaff } from "@/lib/server/auth";
import { getDocumentSettings, saveDocumentSettings } from "@/lib/server/document-store";
import { jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function GET() {
  try {
    await requireStaff();
    const settings = await getDocumentSettings();
    return jsonOk({ settings });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireStaff();
    const body = await readJson<Record<string, unknown>>(request);
    const settings = await saveDocumentSettings(body);
    return jsonOk({ settings });
  } catch (error) {
    return jsonError(error);
  }
}
