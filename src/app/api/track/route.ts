import { after } from "next/server";
import { clientMeta, recordView, touchPresence, type VisitType } from "@/lib/server/visits";
import { cleanString } from "@/lib/server/http";
import { isIpBlocked, recordSecurityEvent } from "@/lib/server/security";

const hits = new Map<string, { count: number; resetAt: number }>();

function throttle(key: string, limit = 180, windowMs = 60_000) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

const TYPES: VisitType[] = ["page", "product", "search"];

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      sessionId?: unknown;
      path?: unknown;
      type?: unknown;
      label?: unknown;
      ping?: unknown;
    };
    const sessionId = cleanString(body.sessionId, 64);
    const path = cleanString(body.path, 300) || "/";
    if (sessionId.length < 8 || !path.startsWith("/")) {
      return new Response(null, { status: 204 });
    }
    const meta = clientMeta(request.headers);
    if (await isIpBlocked(meta.ip)) {
      after(() => recordSecurityEvent({ type: "blocked", meta, path }));
      return new Response(null, { status: 403 });
    }
    if (!throttle(meta.ip || "unknown")) return new Response(null, { status: 429 });

    if (body.ping === true) {
      after(() => touchPresence({ sessionId, path }, meta));
      return new Response(null, { status: 204 });
    }

    const type = TYPES.includes(body.type as VisitType) ? (body.type as VisitType) : "page";
    const label = cleanString(body.label, 160) || path;
    after(() => recordView({ sessionId, path, type, label }, meta));
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 204 });
  }
}
