import { COLLECTIONS, getDb } from "@/lib/server/db";
import { getCatalogState } from "@/lib/server/catalog-store";
import { getContentState, getSiteSettingsState } from "@/lib/server/content-store";
import { categories as seedCategories } from "@/lib/data";
import { gscConfigured, gscPerformance, type GscPage, type GscSummary } from "@/lib/server/gsc";

/* ---------------- Manual snapshots ---------------- */

const SNAPSHOTS_ID = "seo-snapshots";

export type SeoSnapshotKeyword = { query: string; position: number; clicks: number };

export type SeoSnapshot = {
  id: string;
  at: string;
  note: string;
  organicSessions: number;
  clicks: number;
  impressions: number;
  avgPosition: number;
  domainAuthority: number;
  backlinks: number;
  referringDomains: number;
  newBacklinks: number;
  lostBacklinks: number;
  gmbViews: number;
  gmbCalls: number;
  keywords: SeoSnapshotKeyword[];
};

type SnapshotsDoc = { _id: string; data?: SeoSnapshot[]; updatedAt?: string };

const num = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : 0;
};

export async function getSeoSnapshots(): Promise<SeoSnapshot[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    const doc = await db.collection<SnapshotsDoc>(COLLECTIONS.content).findOne({ _id: SNAPSHOTS_ID });
    return Array.isArray(doc?.data) ? doc.data : [];
  } catch {
    return [];
  }
}

export async function saveSeoSnapshot(input: unknown): Promise<SeoSnapshot[]> {
  const raw = (input ?? {}) as Record<string, unknown>;
  const keywords: SeoSnapshotKeyword[] = Array.isArray(raw.keywords)
    ? raw.keywords
        .map((entry) => {
          const row = (entry ?? {}) as Record<string, unknown>;
          const query = typeof row.query === "string" ? row.query.trim().slice(0, 120) : "";
          if (!query) return null;
          return { query, position: num(row.position), clicks: num(row.clicks) };
        })
        .filter((entry): entry is SeoSnapshotKeyword => entry !== null)
        .slice(0, 20)
    : [];
  const snapshot: SeoSnapshot = {
    id: `seo-${Date.now().toString(36)}`,
    at: typeof raw.at === "string" && raw.at ? raw.at : new Date().toISOString().slice(0, 10),
    note: typeof raw.note === "string" ? raw.note.slice(0, 300) : "",
    organicSessions: num(raw.organicSessions),
    clicks: num(raw.clicks),
    impressions: num(raw.impressions),
    avgPosition: num(raw.avgPosition),
    domainAuthority: num(raw.domainAuthority),
    backlinks: num(raw.backlinks),
    referringDomains: num(raw.referringDomains),
    newBacklinks: num(raw.newBacklinks),
    lostBacklinks: num(raw.lostBacklinks),
    gmbViews: num(raw.gmbViews),
    gmbCalls: num(raw.gmbCalls),
    keywords,
  };
  const db = await getDb();
  if (db) {
    const existing = await getSeoSnapshots();
    const list = [snapshot, ...existing].slice(0, 12);
    await db.collection<SnapshotsDoc>(COLLECTIONS.content).updateOne(
      { _id: SNAPSHOTS_ID },
      { $set: { data: list, updatedAt: new Date().toISOString() } },
      { upsert: true }
    );
    return list;
  }
  return [snapshot];
}

/* ---------------- Site audit ---------------- */

export type Probe = { route: string; ms: number; ok: boolean };

export type SeoAudit = {
  technicalHealth: number;
  sitemap: Probe & { urls: number };
  robots: Probe;
  probes: Probe[];
  meta: {
    titleCoverage: number;
    descriptionCoverage: number;
    checked: number;
    weak: { path: string; label: string; issues: string[] }[];
  };
  brokenLinks: { href: string; source: string }[];
  contentScores: { path: string; label: string; score: number; issues: string[] }[];
  contentAverage: number;
  submittedUrls: number;
};

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

function scorePage(input: {
  title: string;
  description: string;
  hasImage: boolean;
  slug: string;
  extraTitleChars?: number;
  minDescription?: number;
}) {
  let score = 100;
  const issues: string[] = [];
  const titleLength = input.title.trim().length + (input.extraTitleChars ?? 0);
  const description = input.description.trim();
  const minDescription = input.minDescription ?? 70;
  if (!input.title.trim()) {
    score -= 30;
    issues.push("Meta title missing");
  } else if (titleLength < 25) {
    score -= 10;
    issues.push("Title under 25 characters");
  } else if (titleLength > 65) {
    score -= 8;
    issues.push("Title may be truncated in search");
  }
  if (!description) {
    score -= 30;
    issues.push("Meta description missing");
  } else if (description.length < minDescription) {
    score -= 20;
    issues.push(`Meta description under ${minDescription} characters`);
  } else if (description.length > 165) {
    score -= 10;
    issues.push("Description over 165 characters");
  }
  if (!input.hasImage) {
    score -= 15;
    issues.push("No image or alt text");
  }
  if (!input.slug) {
    score -= 15;
    issues.push("URL slug missing");
  }
  return { score: Math.max(0, score), issues };
}

async function probe(origin: string, route: string): Promise<Probe> {
  const started = Date.now();
  try {
    const response = await fetch(`${origin}${route}`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    return { route, ms: Date.now() - started, ok: response.ok };
  } catch {
    return { route, ms: -1, ok: false };
  }
}

const STATIC_ROUTES = new Set([
  "/",
  "/products",
  "/offers",
  "/faq",
  "/contact",
  "/about",
  "/privacy-policy",
  "/return-policy",
  "/terms",
  "/warranty-policy",
  "/builder",
  "/cart",
  "/checkout",
  "/wishlist",
  "/compare",
  "/login",
  "/register",
  "/track-order",
  "/account",
  "/account/orders",
  "/account/profile",
  "/search",
]);

type Candidate = { href: string; source: string };

function collectLinks(value: unknown, source: string, out: Candidate[]) {
  if (typeof value === "string") {
    const matches = value.matchAll(/href="(\/[^"]*|https?:\/\/[^"]*)"/g);
    for (const match of matches) out.push({ href: match[1], source });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry) => collectLinks(entry, source, out));
    return;
  }
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  const label =
    (typeof record.title === "string" && record.title) ||
    (typeof record.name === "string" && record.name) ||
    (typeof record.label === "string" && record.label) ||
    source;
  for (const [key, entry] of Object.entries(record)) {
    if (key === "href" || key === "link" || key === "secondaryHref" || key === "ctaHref") {
      if (typeof entry === "string") out.push({ href: entry, source: String(label).slice(0, 80) });
    } else if (key !== "contentHtml" || typeof entry !== "string") {
      if (entry && typeof entry === "object") collectLinks(entry, String(label).slice(0, 80), out);
    }
    if (key === "contentHtml" && typeof entry === "string") collectLinks(entry, String(label).slice(0, 80), out);
  }
}

export async function runSeoAudit(origin: string): Promise<SeoAudit> {
  const [catalog, content, settings] = await Promise.all([getCatalogState(), getContentState(), getSiteSettingsState()]);
  const activeProducts = catalog.products.filter((product) => product.active !== false);
  const catalogCategories = new Set([
    ...seedCategories.map((category) => category.slug),
    ...catalog.categories.map((category) => category.slug),
  ]);
  const brands = new Set(catalog.brands.map((brand) => brand.slug));
  const products = new Set(activeProducts.map((product) => product.slug));
  const posts = new Set((content?.posts ?? []).filter((post) => post.published).map((post) => post.slug));
  const pages = new Set((content?.pages ?? []).filter((page) => page.published).map((page) => page.slug));
  const routes = new Set((content?.pages ?? []).filter((page) => page.published && page.route).map((page) => page.route as string));

  /* Links */
  const candidates: Candidate[] = [];
  collectLinks(settings, "Menu link", candidates);
  if (content) {
    collectLinks(content.rows, "Homepage row", candidates);
    collectLinks(content.offers, "Offer", candidates);
    collectLinks(content.pages, "Page", candidates);
    collectLinks(content.posts, "Post", candidates);
  }
  const seen = new Set<string>();
  const brokenLinks: { href: string; source: string }[] = [];
  for (const candidate of candidates) {
    const href = candidate.href.trim();
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) continue;
    if (!href.startsWith("/")) continue;
    if (seen.has(href)) continue;
    seen.add(href);
    const base = href.split(/[?#]/)[0] || "/";
    const ok =
      STATIC_ROUTES.has(base) ||
      routes.has(base) ||
      /^\/category\/[^/]+$/.test(base) && catalogCategories.has(base.split("/")[2]) ||
      /^\/brand\/[^/]+$/.test(base) && brands.has(base.split("/")[2]) ||
      /^\/product\/[^/]+$/.test(base) && products.has(base.split("/")[2]) ||
      /^\/blog\/[^/]+$/.test(base) && posts.has(base.split("/")[2]) ||
      /^\/page\/[^/]+$/.test(base) && pages.has(base.split("/")[2]) ||
      /^\/documents\/[^/]+\/[^/]+$/.test(base);
    if (!ok) brokenLinks.push({ href, source: candidate.source });
  }

  /* Meta + content scores */
  const scored: { path: string; label: string; score: number; issues: string[] }[] = [];
  for (const product of activeProducts) {
    const title = product.name ?? "";
    const description = product.short || stripHtml(product.shortHtml || "").slice(0, 165);
    const result = scorePage({
      title,
      description,
      hasImage: Boolean(product.images?.[0]),
      slug: product.slug,
      extraTitleChars: 14,
      minDescription: 30,
    });
    scored.push({ path: `/product/${product.slug}`, label: product.name || product.slug, ...result });
  }
  for (const post of content?.posts ?? []) {
    if (!post.published) continue;
    scored.push({
      path: `/blog/${post.slug}`,
      label: post.title || post.slug,
      ...scorePage({ title: post.title ?? "", description: post.excerpt ?? "", hasImage: Boolean(post.cover), slug: post.slug, extraTitleChars: 14 }),
    });
  }
  for (const page of content?.pages ?? []) {
    if (!page.published) continue;
    const path = page.route || `/page/${page.slug}`;
    scored.push({
      path,
      label: page.title || page.slug,
      ...scorePage({ title: page.title ?? "", description: page.excerpt ?? "", hasImage: true, slug: page.slug, extraTitleChars: 14 }),
    });
  }

  const checked = scored.length;
  const titleWeak = scored.filter((entry) => entry.issues.some((issue) => issue.startsWith("Meta title") || issue.startsWith("Title"))).length;
  const descWeak = scored.filter((entry) => entry.issues.some((issue) => issue.startsWith("Description") || issue.startsWith("Meta description"))).length;
  const titleCoverage = checked ? Math.round(((checked - titleWeak) / checked) * 100) : 100;
  const descriptionCoverage = checked ? Math.round(((checked - descWeak) / checked) * 100) : 100;
  const contentAverage = checked ? Math.round(scored.reduce((sum, entry) => sum + entry.score, 0) / checked) : 100;
  const weak = scored
    .filter((entry) => entry.issues.length > 0)
    .sort((a, b) => a.score - b.score)
    .slice(0, 40)
    .map((entry) => ({ path: entry.path, label: entry.label, issues: entry.issues }));
  const contentScores = [...scored].sort((a, b) => a.score - b.score).slice(0, 12);

  /* Live probes */
  const [sitemapRaw, robots, home, productsProbe, sampleProduct] = await Promise.all([
    (async () => {
      const started = Date.now();
      try {
        const response = await fetch(`${origin}/sitemap.xml`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
        const body = response.ok ? await response.text() : "";
        return { route: "/sitemap.xml", ms: Date.now() - started, ok: response.ok, urls: (body.match(/<loc>/g) ?? []).length };
      } catch {
        return { route: "/sitemap.xml", ms: -1, ok: false, urls: 0 };
      }
    })(),
    probe(origin, "/robots.txt"),
    probe(origin, "/"),
    probe(origin, "/products"),
    activeProducts[0] ? probe(origin, `/product/${activeProducts[0].slug}`) : Promise.resolve({ route: "/product", ms: 0, ok: true }),
  ]);
  const probes = [home, productsProbe, sampleProduct];
  const probeOk = probes.filter((entry) => entry.ok).length;

  const technicalHealth = Math.round(
    (sitemapRaw.ok ? 10 : 0) +
      (robots.ok ? 5 : 0) +
      (probeOk / Math.max(1, probes.length)) * 10 +
      (titleCoverage / 100) * 15 +
      (descriptionCoverage / 100) * 20 +
      Math.max(0, 20 - brokenLinks.length * 3) +
      (contentAverage / 100) * 20
  );

  return {
    technicalHealth: Math.min(100, technicalHealth),
    sitemap: sitemapRaw,
    robots,
    probes,
    meta: { titleCoverage, descriptionCoverage, checked, weak },
    brokenLinks: brokenLinks.slice(0, 60),
    contentScores,
    contentAverage,
    submittedUrls: sitemapRaw.urls,
  };
}

/* ---------------- Aggregation ---------------- */

type VisitRow = { _id: string; count: number; label?: string };

export type SeoKeywordRow = { query: string; clicks: number; position: number | null; prevPosition: number | null };

export type SeoPerformance = {
  range: { from: string; to: string };
  source: { gsc: boolean; snapshot: SeoSnapshot | null; snapshots: SeoSnapshot[] };
  audit: SeoAudit;
  totals: {
    technicalHealth: number;
    organicClicks: number | null;
    organicSessions: number | null;
    impressions: number | null;
    ctr: number | null;
    avgPosition: number | null;
    prevClicks: number | null;
    prevImpressions: number | null;
    leads: { contacts: number; orders: number; total: number };
  };
  keywords: SeoKeywordRow[];
  topPages: (GscPage | { path: string; clicks: number; impressions: null; position: null; prevClicks: null })[];
  declining: GscPage[];
  indexed: GscSummary["sitemaps"];
  internalSearches: { label: string; count: number }[];
  fetchedAt: string;
};

export async function seoPerformance(options: { from: Date; to: Date; origin: string }): Promise<SeoPerformance> {
  const db = await getDb();
  const range = { createdAt: { $gte: options.from, $lte: options.to } };

  const [audit, gsc, snapshots, contacts, orders, searches, visits] = await Promise.all([
    runSeoAudit(options.origin),
    gscPerformance(options.from, options.to),
    getSeoSnapshots(),
    (async () => {
      if (!db) return 0;
      try {
        return await db.collection(COLLECTIONS.notifications).countDocuments({ type: "contact", createdAt: range.createdAt });
      } catch {
        return 0;
      }
    })(),
    (async () => {
      if (!db) return 0;
      try {
        return await db.collection(COLLECTIONS.orders).countDocuments({ createdAt: range.createdAt });
      } catch {
        return 0;
      }
    })(),
    (async () => {
      if (!db) return [] as VisitRow[];
      try {
        return (await db
          .collection(COLLECTIONS.visits)
          .aggregate<VisitRow>([
            { $match: { kind: "view", type: "search", ...range } },
            { $group: { _id: "$label", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 12 },
          ])
          .toArray()) as VisitRow[];
      } catch {
        return [] as VisitRow[];
      }
    })(),
    (async () => {
      if (!db) return [] as VisitRow[];
      try {
        return (await db
          .collection(COLLECTIONS.visits)
          .aggregate<VisitRow>([
            { $match: { kind: "view", type: "page", ...range } },
            { $group: { _id: "$path", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 12 },
          ])
          .toArray()) as VisitRow[];
      } catch {
        return [] as VisitRow[];
      }
    })(),
  ]);

  const snapshot = snapshots[0] ?? null;
  const clicks = gsc?.clicks ?? (snapshot ? snapshot.clicks : null);
  const impressions = gsc?.impressions ?? (snapshot ? snapshot.impressions : null);
  const ctr = gsc ? gsc.ctr * 100 : snapshot && snapshot.impressions ? (snapshot.clicks / snapshot.impressions) * 100 : null;
  const avgPosition = gsc?.position ?? (snapshot && snapshot.avgPosition ? snapshot.avgPosition : null);

  const keywords = gsc?.keywords?.length
    ? gsc.keywords
    : snapshot?.keywords?.length
      ? snapshot.keywords.map((entry) => ({ query: entry.query, clicks: entry.clicks, position: entry.position, prevPosition: null }))
      : searches.map((row) => ({ query: row._id, clicks: row.count, position: null, prevPosition: null }));
  const topPages = gsc?.pages?.length
    ? gsc.pages
    : visits.map((row) => ({ path: row._id, clicks: row.count, impressions: null, position: null, prevClicks: null }));
  const declining = gsc?.pages
    ? [...gsc.pages].filter((page) => page.prevClicks > page.clicks).sort((a, b) => b.prevClicks - b.clicks - (a.prevClicks - a.clicks)).slice(0, 8)
    : [];

  return {
    range: { from: options.from.toISOString(), to: options.to.toISOString() },
    source: { gsc: gscConfigured() && Boolean(gsc), snapshot, snapshots },
    audit,
    totals: {
      technicalHealth: audit.technicalHealth,
      organicClicks: clicks,
      organicSessions: snapshot?.organicSessions ?? null,
      impressions,
      ctr,
      avgPosition,
      prevClicks: gsc?.prevClicks ?? null,
      prevImpressions: gsc?.prevImpressions ?? null,
      leads: { contacts, orders, total: contacts + orders },
    },
    keywords,
    topPages,
    declining,
    indexed: gsc?.sitemaps ?? null,
    internalSearches: searches.map((row) => ({ label: row._id || "/", count: row.count })),
    fetchedAt: new Date().toISOString(),
  };
}
