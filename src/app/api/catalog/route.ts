import { revalidateTag } from "next/cache";
import { getCatalogCategories, getCatalogState, saveCatalogState } from "@/lib/server/catalog-store";
import { requireStaff } from "@/lib/server/auth";
import type { CatalogState } from "@/lib/catalog";
import { ApiError, jsonError, jsonOk, readJson } from "@/lib/server/http";

export async function GET() {
  try {
    const state = await getCatalogState();
    // Serve the same category list the page shell was rendered with, so the client swap cannot
    // add or remove tiles after hydration (that used to re-center the Featured Category grid).
    const categories = await getCatalogCategories().catch(() => state.categories);
    return jsonOk({ catalog: { ...state, categories }, updatedAt: new Date().toISOString() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    await requireStaff();
    const body = await readJson<{ catalog?: CatalogState }>(request);
    const catalog = body.catalog;
    if (!catalog || !Array.isArray(catalog.products) || !Array.isArray(catalog.categories)) {
      throw new ApiError(400, "Invalid catalogue payload.");
    }
    if (catalog.products.length > 5000) throw new ApiError(400, "Catalogue is too large.");
    await saveCatalogState(catalog);
    revalidateTag("catalog", "max");
    return jsonOk({ updatedAt: new Date().toISOString() });
  } catch (error) {
    return jsonError(error);
  }
}
