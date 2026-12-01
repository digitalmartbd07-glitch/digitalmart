import { getMongoClient, isMongoConfigured } from "@/lib/mongodb";

const DB_NAME = process.env.MONGODB_DB || "digitalmart";
const DOC_IDS = new Set(["main", "settings"]);

function resolveDocId(request: Request) {
  const doc = new URL(request.url).searchParams.get("doc") || "main";
  return DOC_IDS.has(doc) ? doc : "main";
}

export async function GET(request: Request) {
  if (!isMongoConfigured) {
    return Response.json({ configured: false, updatedAt: null }, { headers: { "Cache-Control": "no-store" } });
  }
  try {
    const client = await getMongoClient();
    const doc = await client
      .db(DB_NAME)
      .collection<{ _id: string; updatedAt?: string }>("site_content")
      .findOne({ _id: resolveDocId(request) }, { projection: { updatedAt: 1 } });
    return Response.json(
      { configured: true, updatedAt: doc?.updatedAt ?? null },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return Response.json({ configured: true, error: "db_error", updatedAt: null }, { status: 500 });
  }
}
