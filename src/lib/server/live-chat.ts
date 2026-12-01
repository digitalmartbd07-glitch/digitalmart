import { ObjectId } from "mongodb";
import { randomBytes } from "node:crypto";
import { COLLECTIONS, getDb } from "@/lib/server/db";

export type LiveChatRole = "user" | "assistant" | "admin";

export type LiveChatMessage = {
  id: string;
  role: LiveChatRole;
  content: string;
  createdAt: Date;
};

export type LiveChatThreadDoc = {
  _id?: ObjectId;
  visitorId: string;
  name: string;
  page: string;
  status: "open" | "closed";
  unreadForAdmin: number;
  unreadForVisitor: number;
  lastMessage: string;
  lastRole: LiveChatRole;
  lastMessageAt: Date;
  messages: LiveChatMessage[];
  createdAt: Date;
  updatedAt: Date;
};

export type ThreadSummary = {
  id: string;
  visitorId: string;
  name: string;
  page: string;
  status: "open" | "closed";
  unread: number;
  lastMessage: string;
  lastRole: LiveChatRole;
  lastMessageAt: string;
  messageCount: number;
};

export type ThreadMessageView = { id: string; role: LiveChatRole; content: string; at: string };

export type ThreadDetail = ThreadSummary & { visitorUnread: number; messages: ThreadMessageView[] };

export type VisitorThread = {
  visitorId: string;
  status: "open" | "closed";
  unreadForVisitor: number;
  messages: ThreadMessageView[];
};

export const VISITOR_ID_PATTERN = /^[a-zA-Z0-9_-]{6,64}$/;

const MAX_STORED_MESSAGES = 400;

const newMessageId = () => `m-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;

function collection() {
  return getDb().then((db) =>
    db ? db.collection<LiveChatThreadDoc>(COLLECTIONS.liveChat) : null
  );
}

function toSummary(doc: LiveChatThreadDoc & { _id: ObjectId }): ThreadSummary {
  return {
    id: doc._id.toString(),
    visitorId: doc.visitorId,
    name: doc.name || "",
    page: doc.page || "",
    status: doc.status,
    unread: doc.unreadForAdmin ?? 0,
    lastMessage: doc.lastMessage || "",
    lastRole: doc.lastRole,
    lastMessageAt: (doc.lastMessageAt ?? doc.updatedAt ?? doc.createdAt).toISOString(),
    messageCount: doc.messages?.length ?? 0,
  };
}

const toMessageView = (message: LiveChatMessage): ThreadMessageView => ({
  id: message.id,
  role: message.role,
  content: message.content,
  at: new Date(message.createdAt).toISOString(),
});

export function toThreadDetail(doc: LiveChatThreadDoc & { _id: ObjectId }): ThreadDetail {
  return {
    ...toSummary(doc),
    visitorUnread: doc.unreadForVisitor ?? 0,
    messages: (doc.messages ?? []).map(toMessageView),
  };
}

export function toVisitorThread(doc: LiveChatThreadDoc & { _id: ObjectId }): VisitorThread {
  return {
    visitorId: doc.visitorId,
    status: doc.status,
    unreadForVisitor: doc.unreadForVisitor ?? 0,
    messages: (doc.messages ?? []).map(toMessageView),
  };
}

export async function getVisitorThread(visitorId: string) {
  const col = await collection();
  if (!col) return null;
  return col.findOne({ visitorId });
}

export async function appendVisitorMessage(visitorId: string, content: string, page: string) {
  const col = await collection();
  if (!col) return null;
  const now = new Date();
  const message: LiveChatMessage = { id: newMessageId(), role: "user", content, createdAt: now };
  await col.updateOne(
    { visitorId },
    {
      $setOnInsert: { visitorId, name: "", createdAt: now },
      $set: {
        page: page.slice(0, 300),
        status: "open",
        lastMessage: content.slice(0, 180),
        lastRole: "user",
        lastMessageAt: now,
        updatedAt: now,
      },
      $inc: { unreadForAdmin: 1, unreadForVisitor: 0 },
      $push: { messages: { $each: [message], $slice: -MAX_STORED_MESSAGES } },
    },
    { upsert: true }
  );
  return col.findOne({ visitorId });
}

export async function appendAssistantReply(visitorId: string, content: string) {
  const col = await collection();
  if (!col) return null;
  const now = new Date();
  const message: LiveChatMessage = { id: newMessageId(), role: "assistant", content, createdAt: now };
  await col.updateOne(
    { visitorId },
    {
      $set: {
        lastMessage: content.slice(0, 180),
        lastRole: "assistant",
        lastMessageAt: now,
        updatedAt: now,
      },
      $push: { messages: { $each: [message], $slice: -MAX_STORED_MESSAGES } },
    }
  );
  return col.findOne({ visitorId });
}

export async function appendAdminReply(threadId: string, content: string) {
  const col = await collection();
  if (!col) return null;
  const _id = new ObjectId(threadId);
  const now = new Date();
  const message: LiveChatMessage = { id: newMessageId(), role: "admin", content, createdAt: now };
  await col.updateOne(
    { _id },
    {
      $set: {
        lastMessage: content.slice(0, 180),
        lastRole: "admin",
        lastMessageAt: now,
        updatedAt: now,
        unreadForAdmin: 0,
      },
      $inc: { unreadForVisitor: 1 },
      $push: { messages: { $each: [message], $slice: -MAX_STORED_MESSAGES } },
    }
  );
  return col.findOne({ _id });
}

export async function getThreadById(threadId: string) {
  if (!ObjectId.isValid(threadId)) return null;
  const col = await collection();
  if (!col) return null;
  return col.findOne({ _id: new ObjectId(threadId) });
}

export async function listThreads(limit = 100) {
  const col = await collection();
  if (!col) return [];
  const docs = await col
    .find({})
    .sort({ lastMessageAt: -1 })
    .limit(Math.min(Math.max(limit, 1), 200))
    .toArray();
  return docs.map(toSummary);
}

export async function unreadThreadCount() {
  const col = await collection();
  if (!col) return 0;
  return col.countDocuments({ unreadForAdmin: { $gt: 0 } });
}

export async function markThreadRead(threadId: string) {
  const col = await collection();
  if (!col || !ObjectId.isValid(threadId)) return;
  await col.updateOne({ _id: new ObjectId(threadId) }, { $set: { unreadForAdmin: 0 } });
}

export async function markVisitorRead(visitorId: string) {
  const col = await collection();
  if (!col) return;
  await col.updateOne({ visitorId, unreadForVisitor: { $gt: 0 } }, { $set: { unreadForVisitor: 0 } });
}

export async function setThreadStatus(threadId: string, status: "open" | "closed") {
  const col = await collection();
  if (!col || !ObjectId.isValid(threadId)) return null;
  const _id = new ObjectId(threadId);
  await col.updateOne({ _id }, { $set: { status, updatedAt: new Date() } });
  return col.findOne({ _id });
}

export async function deleteThread(threadId: string) {
  const col = await collection();
  if (!col || !ObjectId.isValid(threadId)) return false;
  const result = await col.deleteOne({ _id: new ObjectId(threadId) });
  return result.deletedCount > 0;
}
