import { revalidateTag } from "next/cache";
import { getMongoClient, isMongoConfigured } from "@/lib/mongodb";
import { requireStaff } from "@/lib/server/auth";

const DB_NAME = process.env.MONGODB_DB || "digitalmart";
const DOC_IDS = new Set(["main", "settings"]);

function resolveDocId(request: Request) {
  const doc = new URL(request.url).searchParams.get("doc") || "main";
  return DOC_IDS.has(doc) ? doc : "main";
}

type StoredDoc = {
  _id: string;
  data: unknown;
  updatedAt: string;
};

export async function GET(request: Request) {
  if (!isMongoConfigured) {
    return Response.json({ configured: false, data: null, updatedAt: null });
  }
  try {
    const client = await getMongoClient();
    const doc = await client
      .db(DB_NAME)
      .collection<StoredDoc>("site_content")
      .findOne({ _id: resolveDocId(request) });
    return Response.json({ configured: true, data: doc?.data ?? null, updatedAt: doc?.updatedAt ?? null });
  } catch {
    return Response.json({ configured: true, error: "db_error", data: null, updatedAt: null }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    await requireStaff();
  } catch {
    return Response.json({ configured: true, error: "unauthorized" }, { status: 401 });
  }
  if (!isMongoConfigured) {
    return Response.json({ configured: false });
  }
  try {
    const body = (await request.json()) as { data?: unknown };
    if (!body || typeof body.data !== "object" || body.data === null) {
      return Response.json({ configured: true, error: "invalid_payload" }, { status: 400 });
    }
    const updatedAt = new Date().toISOString();
    const docId = resolveDocId(request);
    const client = await getMongoClient();
    await client
      .db(DB_NAME)
      .collection<StoredDoc>("site_content")
      .updateOne({ _id: docId }, { $set: { data: body.data, updatedAt } }, { upsert: true });
    revalidateTag("content", "max");
    if (docId === "settings") revalidateTag("settings", "max");
    return Response.json({ configured: true, ok: true, updatedAt });
  } catch {
    return Response.json({ configured: true, error: "db_error" }, { status: 500 });
  }
}
