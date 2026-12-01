import type { MetadataRoute } from "next";
import { getCatalogState } from "@/lib/server/catalog-store";
import { getContentState } from "@/lib/server/content-store";

const BASE = "https://digitalmartbd.com";

const staticRoutes: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/products", priority: 0.9, changeFrequency: "daily" },
  { path: "/offers", priority: 0.8, changeFrequency: "daily" },
  { path: "/brand", priority: 0.6, changeFrequency: "weekly" },
  { path: "/blog", priority: 0.6, changeFrequency: "weekly" },
  { path: "/builder", priority: 0.7, changeFrequency: "weekly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/return-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/warranty-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/track-order", priority: 0.4, changeFrequency: "monthly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [catalog, content] = await Promise.all([
    getCatalogState().catch(() => null),
    getContentState().catch(() => null),
  ]);

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${BASE}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  if (catalog) {
    for (const category of catalog.categories) {
      if (category.visible === false) continue;
      entries.push({ url: `${BASE}/category/${category.slug}`, lastModified: now, changeFrequency: "daily", priority: 0.8 });
    }
    for (const brand of catalog.brands) {
      if (brand.visible === false) continue;
      entries.push({ url: `${BASE}/brand/${brand.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.6 });
    }
    for (const product of catalog.products) {
      if (!product.active) continue;
      entries.push({ url: `${BASE}/product/${product.slug}`, lastModified: now, changeFrequency: "daily", priority: 0.9 });
    }
  }

  if (content) {
    for (const post of content.posts) {
      if (!post.published) continue;
      entries.push({
        url: `${BASE}/blog/${post.slug}`,
        lastModified: post.date ? new Date(post.date) : now,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    for (const page of content.pages) {
      if (!page.published || page.route) continue;
      entries.push({ url: `${BASE}/page/${page.slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.5 });
    }
  }

  return entries;
}
