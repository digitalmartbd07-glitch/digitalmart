import { requireStaff } from "@/lib/server/auth";
import { sendTestMail } from "@/lib/server/mailer";
import { jsonError, jsonOk } from "@/lib/server/http";

export async function POST() {
  try {
    await requireStaff();
    const result = await sendTestMail();
    return jsonOk({ result });
  } catch (error) {
    return jsonError(error);
  }
}
