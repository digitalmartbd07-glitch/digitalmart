import { cacheLife, cacheTag } from "next/cache";
import { getMongoClient, isMongoConfigured } from "@/lib/mongodb";
import { normalizeContent, type ContentState } from "@/lib/content";
import { defaultSiteSettings, mergeSettings, type SiteSettings } from "@/lib/site-settings";

const DB_NAME = process.env.MONGODB_DB || "digitalmart";

type StoredDoc = { _id: string; data: unknown; updatedAt: string };

/**
 * Server copy of the homepage content. Rendering it with the first HTML keeps the storefront
 * from re-laying itself out when the client pull lands a moment later.
 */
export async function getContentState(): Promise<ContentState | null> {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  if (!isMongoConfigured) return null;
  try {
    const client = await getMongoClient();
    const doc = (await client
      .db(DB_NAME)
      .collection<StoredDoc>("site_content")
      .findOne({ _id: "main" })) as StoredDoc | null;
    return doc?.data ? normalizeContent(doc.data as Partial<ContentState>) : null;
  } catch {
    return null;
  }
}

/**
 * Server copy of the store settings so the product page can render its admin-chosen layout
 * (visible sections, sticky gallery, banner) on the first paint instead of after hydration.
 */
export async function getSiteSettingsState(): Promise<SiteSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("minutes");
  if (!isMongoConfigured) return defaultSiteSettings;
  try {
    const client = await getMongoClient();
    const doc = (await client
      .db(DB_NAME)
      .collection<StoredDoc>("site_content")
      .findOne({ _id: "settings" })) as StoredDoc | null;
    return mergeSettings(doc?.data ? (doc.data as Partial<SiteSettings>) : null);
  } catch {
    return defaultSiteSettings;
  }
}
