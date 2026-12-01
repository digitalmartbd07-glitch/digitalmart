import { NextResponse } from "next/server";
import { generateAssistantReply, type ChatTurn } from "@/lib/server/chat-ai";

const MAX_MESSAGES = 20;
const MAX_CHARS = 2000;

const rateHits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (rateHits.get(ip) ?? []).filter((time) => now - time < 60_000);
  recent.push(now);
  rateHits.set(ip, recent);
  return recent.length > 20;
}

function sanitizeMessages(value: unknown): ChatTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is ChatTurn => {
      if (!item || typeof item !== "object") return false;
      const record = item as Record<string, unknown>;
      return (record.role === "user" || record.role === "assistant") && typeof record.content === "string";
    })
    .slice(-MAX_MESSAGES)
    .map((item) => ({ role: item.role, content: item.content.slice(0, MAX_CHARS) }));
}

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local";
    if (rateLimited(ip)) {
      return NextResponse.json({ error: "Too many messages. Please wait a moment." }, { status: 429 });
    }

    const body = (await request.json()) as { messages?: unknown };
    const messages = sanitizeMessages(body.messages);
    const lastUser = [...messages].reverse().find((message) => message.role === "user");
    if (!lastUser || !lastUser.content.trim()) {
      return NextResponse.json({ error: "Please type a question first." }, { status: 400 });
    }

    const { reply, provider } = await generateAssistantReply(messages, lastUser.content);
    return NextResponse.json({ reply, provider });
  } catch {
    return NextResponse.json({ error: "The assistant is unavailable right now." }, { status: 500 });
  }
}
