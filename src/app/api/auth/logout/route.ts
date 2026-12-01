import { destroySession } from "@/lib/server/auth";
import { jsonError, jsonOk } from "@/lib/server/http";

export async function POST() {
  try {
    await destroySession();
    return jsonOk({});
  } catch (error) {
    return jsonError(error);
  }
}
