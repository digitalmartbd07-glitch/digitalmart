import { requireStaff } from "@/lib/server/auth";
import { getMailSettingsSummary, saveMailSettings } from "@/lib/server/mailer";
import { jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function GET() {
  try {
    await requireStaff();
    const summary = await getMailSettingsSummary();
    return jsonOk({ mail: summary });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireStaff();
    const body = await readJson<{
      host?: string;
      port?: number | string;
      secure?: boolean;
      user?: string;
      pass?: string;
      fromName?: string;
      fromEmail?: string;
      recipients?: string[];
    }>(request);
    const summary = await saveMailSettings(body);
    return jsonOk({ mail: summary });
  } catch (error) {
    return jsonError(error);
  }
}
