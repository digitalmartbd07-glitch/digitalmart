import { COLLECTIONS, getDb } from "@/lib/server/db";
import {
  DEFAULT_DOCUMENT_SETTINGS,
  mergeDocumentSettings,
  type DocumentSettings,
} from "@/lib/document-settings";

const DOC_ID = "documents";

type DocumentSettingsDoc = {
  _id: string;
  data?: Partial<DocumentSettings>;
  updatedAt?: string;
};

export async function getDocumentSettings(): Promise<DocumentSettings> {
  try {
    const db = await getDb();
    if (!db) return { ...DEFAULT_DOCUMENT_SETTINGS };
    const doc = await db
      .collection<DocumentSettingsDoc>(COLLECTIONS.content)
      .findOne({ _id: DOC_ID });
    return mergeDocumentSettings(doc?.data);
  } catch {
    return { ...DEFAULT_DOCUMENT_SETTINGS };
  }
}

export async function saveDocumentSettings(input: unknown): Promise<DocumentSettings> {
  const db = await getDb();
  const settings = mergeDocumentSettings(input);
  if (!db) return settings;
  await db.collection<DocumentSettingsDoc>(COLLECTIONS.content).updateOne(
    { _id: DOC_ID },
    { $set: { data: settings, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
  return settings;
}
