import { getMongoClient, isMongoConfigured } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

const DB_NAME = process.env.MONGODB_DB || "digitalmart";
const DOC_ID = "main";

type StoredDoc = {
  _id: string;
  data: unknown;
  updatedAt: string;
};

export async function GET() {
  if (!isMongoConfigured) {
    return Response.json({ configured: false, data: null, updatedAt: null });
  }
  try {
    const client = await getMongoClient();
    const doc = await client.db(DB_NAME).collection<StoredDoc>("site_content").findOne({ _id: DOC_ID });
    return Response.json({ configured: true, data: doc?.data ?? null, updatedAt: doc?.updatedAt ?? null });
  } catch {
    return Response.json({ configured: true, error: "db_error", data: null, updatedAt: null }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!isMongoConfigured) {
    return Response.json({ configured: false });
  }
  try {
    const body = (await request.json()) as { data?: unknown };
    if (!body || typeof body.data !== "object" || body.data === null) {
      return Response.json({ configured: true, error: "invalid_payload" }, { status: 400 });
    }
    const updatedAt = new Date().toISOString();
    const client = await getMongoClient();
    await client
      .db(DB_NAME)
      .collection<StoredDoc>("site_content")
      .updateOne({ _id: DOC_ID }, { $set: { data: body.data, updatedAt } }, { upsert: true });
    return Response.json({ configured: true, ok: true, updatedAt });
  } catch {
    return Response.json({ configured: true, error: "db_error" }, { status: 500 });
  }
}
