import { after } from "next/server";
import { ApiError, BD_PHONE_PATTERN, EMAIL_PATTERN, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { deliverNotification, notifyContact } from "@/lib/server/notifications";

const hits = new Map<string, { count: number; resetAt: number }>();

function throttle(key: string) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return;
  }
  entry.count += 1;
  if (entry.count > 10) throw new ApiError(429, "Too many messages. Please wait a few minutes.");
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    throttle(ip);
    const body = await readJson<{
      name?: string;
      phone?: string;
      email?: string;
      topic?: string;
      orderId?: string;
      message?: string;
    }>(request);
    const name = cleanString(body.name, 120);
    const phone = cleanString(body.phone, 20).replace(/[^\d]/g, "");
    const email = cleanString(body.email, 160).toLowerCase();
    const topic = cleanString(body.topic, 80) || "Website enquiry";
    const orderId = cleanString(body.orderId, 40);
    const message = cleanString(body.message, 2000);

    if (name.length < 2) throw new ApiError(400, "Please enter your full name.");
    if (!BD_PHONE_PATTERN.test(phone)) throw new ApiError(400, "Enter a valid 11-digit mobile number.");
    if (email && !EMAIL_PATTERN.test(email)) throw new ApiError(400, "Enter a valid email address.");
    if (message.length < 10) throw new ApiError(400, "Please describe your query in at least 10 characters.");

    const id = await notifyContact({ name, phone, email, topic, orderId, message });
    if (!id) throw new ApiError(503, "Could not save your message. Please try again.");
    after(() => deliverNotification(id));
    return jsonOk({ received: true });
  } catch (error) {
    return jsonError(error);
  }
}
