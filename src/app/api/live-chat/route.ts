import { ApiError, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { generateAssistantReply, type ChatTurn } from "@/lib/server/chat-ai";
import {
  VISITOR_ID_PATTERN,
  appendAssistantReply,
  appendVisitorMessage,
  getVisitorThread,
  markVisitorRead,
  toVisitorThread,
} from "@/lib/server/live-chat";

const rateHits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (rateHits.get(ip) ?? []).filter((time) => now - time < 60_000);
  recent.push(now);
  rateHits.set(ip, recent);
  return recent.length > 30;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const visitorId = cleanString(url.searchParams.get("visitorId"), 64);
    if (!VISITOR_ID_PATTERN.test(visitorId)) throw new ApiError(400, "Invalid chat session.");

    const thread = await getVisitorThread(visitorId);
    if (!thread) return jsonOk({ thread: null });
    const markRead = url.searchParams.get("read") === "1";
    if (markRead) await markVisitorRead(visitorId);
    return jsonOk({
      thread: { ...toVisitorThread(thread), unreadForVisitor: markRead ? 0 : thread.unreadForVisitor ?? 0 },
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local";
    if (rateLimited(ip)) throw new ApiError(429, "Too many messages. Please wait a moment.");

    const body = await readJson<{ visitorId?: string; message?: string; page?: string }>(request);
    const visitorId = cleanString(body.visitorId, 64);
    if (!VISITOR_ID_PATTERN.test(visitorId)) throw new ApiError(400, "Invalid chat session.");
    const message = cleanString(body.message, 1200);
    if (!message) throw new ApiError(400, "Please type a message first.");

    const thread = await appendVisitorMessage(visitorId, message, cleanString(body.page, 300));

    if (!thread) {
      const { reply } = await generateAssistantReply([{ role: "user", content: message }], message);
      return jsonOk({ thread: null, reply });
    }

    const history: ChatTurn[] = thread.messages
      .slice(-16)
      .map((entry) => ({
        role: entry.role === "user" ? "user" : "assistant",
        content: entry.content,
      }));

    const { reply } = await generateAssistantReply(history, message);
    const updated = (await appendAssistantReply(visitorId, reply)) ?? thread;
    await markVisitorRead(visitorId);
    return jsonOk({ thread: { ...toVisitorThread(updated), unreadForVisitor: 0 } });
  } catch (error) {
    return jsonError(error);
  }
}
