import { ObjectId } from "mongodb";
import { requireUser } from "@/lib/server/auth";
import { createOrder, listOrdersForUser } from "@/lib/server/orders";
import { jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function GET() {
  try {
    const user = await requireUser();
    const orders = await listOrdersForUser(new ObjectId(user.id));
    return jsonOk({ orders });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await readJson<Parameters<typeof createOrder>[0]>(request);
    const result = await createOrder(body, new ObjectId(user.id), user.email);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}
