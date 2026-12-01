import { createSign } from "node:crypto";

/**
 * Optional Google Search Console integration. Set in the environment:
 *   GSC_SERVICE_ACCOUNT_EMAIL — service-account email added as a user in Search Console
 *   GSC_PRIVATE_KEY           — the service account's private key (newlines as \n)
 *   GSC_SITE_URL              — property exactly as shown in Search Console,
 *                               e.g. "sc-domain:digitalmartbd.com" or "https://digitalmartbd.com/"
 * Without these values the dashboard falls back to manual snapshots and on-site data.
 */

export type GscKeyword = {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  prevPosition: number | null;
};

export type GscPage = {
  path: string;
  clicks: number;
  impressions: number;
  position: number;
  prevClicks: number;
};

export type GscSitemapStatus = {
  count: number;
  submitted: number;
  indexed: number;
  lastSubmitted: string | null;
};

export type GscSummary = {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  prevClicks: number;
  prevImpressions: number;
  keywords: GscKeyword[];
  pages: GscPage[];
  sitemaps: GscSitemapStatus | null;
  fetchedAt: string;
};

const TOKEN_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

declare global {
  var dmGscToken: { value: string; expiresAt: number } | undefined;
  var dmGscCache: Map<string, { data: GscSummary | null; at: number }> | undefined;
}

function config() {
  const email = process.env.GSC_SERVICE_ACCOUNT_EMAIL?.trim();
  const rawKey = process.env.GSC_PRIVATE_KEY?.trim();
  const site = process.env.GSC_SITE_URL?.trim();
  if (!email || !rawKey || !site) return null;
  return { email, key: rawKey.replace(/\\n/g, "\n"), site };
}

export function gscConfigured(): boolean {
  return config() !== null;
}

const b64url = (input: string | Buffer) => Buffer.from(input).toString("base64url");

async function accessToken(email: string, key: string): Promise<string> {
  const cached = global.dmGscToken;
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.value;

  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({ iss: email, scope: TOKEN_SCOPE, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const signature = signer.sign(key).toString("base64url");

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claim}.${signature}`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Search Console token failed (${response.status})`);
  const body = (await response.json()) as { access_token: string; expires_in: number };
  global.dmGscToken = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
  return body.access_token;
}

type GscRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };

async function query(
  token: string,
  site: string,
  body: { startDate: string; endDate: string; dimensions?: string[]; rowLimit?: number }
): Promise<GscRow[]> {
  const response = await fetch(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    }
  );
  if (!response.ok) throw new Error(`Search Console query failed (${response.status})`);
  const data = (await response.json()) as { rows?: GscRow[] };
  return data.rows ?? [];
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

async function sitemapStatus(token: string, site: string): Promise<GscSitemapStatus | null> {
  try {
    const response = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/sitemaps`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      sitemap?: { lastSubmitted?: string; contents?: { submitted?: string; indexed?: string }[] }[];
    };
    const entries = data.sitemap ?? [];
    if (!entries.length) return null;
    let submitted = 0;
    let indexed = 0;
    let lastSubmitted: string | null = null;
    for (const entry of entries) {
      for (const content of entry.contents ?? []) {
        submitted += Number(content.submitted ?? 0);
        indexed += Number(content.indexed ?? 0);
      }
      if (entry.lastSubmitted && (!lastSubmitted || entry.lastSubmitted > lastSubmitted)) {
        lastSubmitted = entry.lastSubmitted;
      }
    }
    return { count: entries.length, submitted, indexed, lastSubmitted };
  } catch {
    return null;
  }
}

const pathOf = (url: string) => {
  try {
    return new URL(url).pathname || "/";
  } catch {
    return url;
  }
};

/** Search Console data for a window compared with the window of the same length right before it. */
export async function gscPerformance(from: Date, to: Date): Promise<GscSummary | null> {
  const cfg = config();
  if (!cfg) return null;
  const key = `${isoDate(from)}..${isoDate(to)}`;
  if (!global.dmGscCache) global.dmGscCache = new Map();
  const cached = global.dmGscCache.get(key);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return cached.data;

  const span = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1);
  const prevTo = new Date(from.getTime() - 86_400_000);
  const prevFrom = new Date(prevTo.getTime() - (span - 1) * 86_400_000);

  try {
    const token = await accessToken(cfg.email, cfg.key);
    const [totals, prevTotals, queries, prevQueries, pages, prevPages, sitemaps] = await Promise.all([
      query(token, cfg.site, { startDate: isoDate(from), endDate: isoDate(to) }),
      query(token, cfg.site, { startDate: isoDate(prevFrom), endDate: isoDate(prevTo) }),
      query(token, cfg.site, { startDate: isoDate(from), endDate: isoDate(to), dimensions: ["query"], rowLimit: 25 }),
      query(token, cfg.site, { startDate: isoDate(prevFrom), endDate: isoDate(prevTo), dimensions: ["query"], rowLimit: 100 }),
      query(token, cfg.site, { startDate: isoDate(from), endDate: isoDate(to), dimensions: ["page"], rowLimit: 25 }),
      query(token, cfg.site, { startDate: isoDate(prevFrom), endDate: isoDate(prevTo), dimensions: ["page"], rowLimit: 100 }),
      sitemapStatus(token, cfg.site),
    ]);

    const prevQueryPosition = new Map(prevQueries.map((row) => [row.keys?.[0] ?? "", row.position]));
    const prevPageClicks = new Map(prevPages.map((row) => [pathOf(row.keys?.[0] ?? ""), row.clicks]));

    const summary: GscSummary = {
      clicks: totals.reduce((sum, row) => sum + row.clicks, 0),
      impressions: totals.reduce((sum, row) => sum + row.impressions, 0),
      ctr: totals.reduce((sum, row) => sum + row.clicks, 0) / Math.max(1, totals.reduce((sum, row) => sum + row.impressions, 0)),
      position: totals[0]?.position ?? 0,
      prevClicks: prevTotals.reduce((sum, row) => sum + row.clicks, 0),
      prevImpressions: prevTotals.reduce((sum, row) => sum + row.impressions, 0),
      keywords: queries.map((row) => ({
        query: row.keys?.[0] ?? "",
        clicks: Math.round(row.clicks),
        impressions: Math.round(row.impressions),
        ctr: row.ctr,
        position: row.position,
        prevPosition: prevQueryPosition.get(row.keys?.[0] ?? "") ?? null,
      })),
      pages: pages.map((row) => {
        const path = pathOf(row.keys?.[0] ?? "");
        return {
          path,
          clicks: Math.round(row.clicks),
          impressions: Math.round(row.impressions),
          position: row.position,
          prevClicks: Math.round(prevPageClicks.get(path) ?? 0),
        };
      }),
      sitemaps,
      fetchedAt: new Date().toISOString(),
    };
    global.dmGscCache.set(key, { data: summary, at: Date.now() });
    return summary;
  } catch {
    global.dmGscCache.set(key, { data: null, at: Date.now() });
    return null;
  }
}
