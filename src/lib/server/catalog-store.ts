import { cacheLife, cacheTag } from "next/cache";
import { normalizeCatalog, seedCatalog, type CatalogCategory, type CatalogProduct, type CatalogState } from "@/lib/catalog";
import { COLLECTIONS, getDb } from "@/lib/server/db";

type CatalogDoc = {
  _id: string;
  data: CatalogState;
  updatedAt: string;
};

export async function getCatalogState(): Promise<CatalogState> {
  const db = await getDb();
  if (!db) return seedCatalog();

  const doc = (await db
    .collection<CatalogDoc>(COLLECTIONS.catalog)
    .findOne({ _id: "main" })) as CatalogDoc | null;
  if (doc?.data && Array.isArray(doc.data.products)) {
    const state = normalizeCatalog(doc.data);
    if (!Array.isArray(doc.data.brands)) await saveCatalogState(state);
    return state;
  }

  const seeded = seedCatalog();
  await saveCatalogState(seeded);
  return seeded;
}

export async function getCatalogCategories(): Promise<CatalogCategory[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  const state = await getCatalogState();
  return state.categories;
}

export async function saveCatalogState(state: CatalogState) {
  const db = await getDb();
  if (!db) return;
  const updatedAt = new Date().toISOString();
  await db
    .collection<CatalogDoc>(COLLECTIONS.catalog)
    .updateOne({ _id: "main" }, { $set: { data: normalizeCatalog(state), updatedAt } }, { upsert: true });
}

export async function findCatalogProduct(slug: string): Promise<CatalogProduct | undefined> {
  const catalog = await getCatalogState();
  return catalog.products.find((product) => product.slug === slug);
}

export async function decrementStock(lines: { slug: string; qty: number }[]) {
  const db = await getDb();
  if (!db) return;
  const applied: { slug: string; qty: number }[] = [];
  try {
    for (const line of lines) {
      const result = await db.collection<CatalogDoc>(COLLECTIONS.catalog).updateOne(
        { _id: "main" },
        { $inc: { "data.products.$[item].stock": -line.qty } },
        { arrayFilters: [{ "item.slug": line.slug, "item.stock": { $gte: line.qty } }] }
      );
      if (result.matchedCount === 0) {
        throw new Error(`Not enough stock for ${line.slug}`);
      }
      applied.push(line);
    }
  } catch (error) {
    for (const line of applied) {
      await db.collection<CatalogDoc>(COLLECTIONS.catalog).updateOne(
        { _id: "main" },
        { $inc: { "data.products.$[item].stock": line.qty } },
        { arrayFilters: [{ "item.slug": line.slug }] }
      );
    }
    throw error;
  }
}

export async function restoreStock(lines: { slug: string; qty: number }[]) {
  const db = await getDb();
  if (!db || lines.length === 0) return;
  for (const line of lines) {
    await db.collection<CatalogDoc>(COLLECTIONS.catalog).updateOne(
      { _id: "main" },
      { $inc: { "data.products.$[item].stock": line.qty } },
      { arrayFilters: [{ "item.slug": line.slug }] }
    );
  }
}
