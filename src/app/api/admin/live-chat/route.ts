import { requireStaff } from "@/lib/server/auth";
import { ApiError, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";
import {
  appendAdminReply,
  deleteThread,
  getThreadById,
  listThreads,
  markThreadRead,
  setThreadStatus,
  toThreadDetail,
  unreadThreadCount,
} from "@/lib/server/live-chat";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireStaff();
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (id) {
      const thread = await getThreadById(id);
      if (!thread) throw new ApiError(404, "Conversation not found.");
      await markThreadRead(id);
      return jsonOk({ thread: { ...toThreadDetail(thread), unread: 0 } });
    }
    const limit = Number(url.searchParams.get("limit") ?? 100) || 100;
    const [threads, unread] = await Promise.all([listThreads(limit), unreadThreadCount()]);
    return jsonOk({ threads, unread });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireStaff();
    const body = await readJson<{ id?: string; message?: string }>(request);
    const id = cleanString(body.id, 40);
    const message = cleanString(body.message, 2000);
    if (!id || !message) throw new ApiError(400, "Type a reply before sending.");

    const thread = await appendAdminReply(id, message);
    if (!thread) throw new ApiError(404, "Conversation not found.");
    return jsonOk({ thread: toThreadDetail(thread), unread: await unreadThreadCount() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireStaff();
    const body = await readJson<{ id?: string; action?: string }>(request);
    const id = cleanString(body.id, 40);
    if (!id) throw new ApiError(400, "Conversation id is required.");

    if (body.action === "read") {
      await markThreadRead(id);
      return jsonOk({ unread: await unreadThreadCount() });
    }
    if (body.action === "close" || body.action === "reopen") {
      const thread = await setThreadStatus(id, body.action === "close" ? "closed" : "open");
      if (!thread) throw new ApiError(404, "Conversation not found.");
      return jsonOk({ thread: toThreadDetail(thread) });
    }
    throw new ApiError(400, "Unknown action.");
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireStaff();
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const removed = await deleteThread(id);
    if (!removed) throw new ApiError(404, "Conversation not found.");
    return jsonOk({ removed: true, unread: await unreadThreadCount() });
  } catch (error) {
    return jsonError(error);
  }
}
