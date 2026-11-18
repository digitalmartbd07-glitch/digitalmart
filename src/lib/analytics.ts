export type AnalyticsEventType = "page" | "product" | "search" | "login";

export type AnalyticsEvent = {
  id: string;
  type: AnalyticsEventType;
  path: string;
  label: string;
  at: number;
};

const EVENTS_KEY = "dm_analytics_events_v1";
const PRESENCE_KEY = "dm_analytics_presence_v1";
const MAX_EVENTS = 800;
const PRESENCE_TTL = 20_000;

export const ANALYTICS_EVENT = "dm-analytics-update";

const hasWindow = () => typeof window !== "undefined";

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}

export function readAnalyticsEvents(): AnalyticsEvent[] {
  if (!hasWindow()) return [];
  const events = readJson<AnalyticsEvent[]>(EVENTS_KEY, []);
  return Array.isArray(events) ? events : [];
}

export function trackEvent(type: AnalyticsEventType, path: string, label = "") {
  if (!hasWindow()) return;
  const events = readAnalyticsEvents();
  const last = events[0];
  const now = Date.now();
  if (last && last.type === type && last.path === path && last.label === label && now - last.at < 1500) return;
  writeJson(
    EVENTS_KEY,
    [{ id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`, type, path, label, at: now }, ...events].slice(
      0,
      MAX_EVENTS
    )
  );
  window.dispatchEvent(new Event(ANALYTICS_EVENT));
}

export function clearAnalytics() {
  if (!hasWindow()) return;
  writeJson(EVENTS_KEY, []);
  window.dispatchEvent(new Event(ANALYTICS_EVENT));
}

export function subscribeAnalytics(listener: () => void) {
  if (!hasWindow()) return () => {};
  const handler = () => listener();
  window.addEventListener(ANALYTICS_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(ANALYTICS_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function touchPresence(tabId: string) {
  if (!hasWindow()) return;
  const map = readJson<Record<string, number>>(PRESENCE_KEY, {});
  const now = Date.now();
  const fresh: Record<string, number> = {};
  for (const [id, at] of Object.entries(map)) {
    if (now - at < PRESENCE_TTL) fresh[id] = at;
  }
  fresh[tabId] = now;
  writeJson(PRESENCE_KEY, fresh);
}

export function endPresence(tabId: string) {
  if (!hasWindow()) return;
  const map = readJson<Record<string, number>>(PRESENCE_KEY, {});
  delete map[tabId];
  writeJson(PRESENCE_KEY, map);
}

export function liveVisitorCount() {
  if (!hasWindow()) return 0;
  const map = readJson<Record<string, number>>(PRESENCE_KEY, {});
  const now = Date.now();
  return Object.values(map).filter((at) => now - at < PRESENCE_TTL).length;
}

export type AnalyticsSummary = {
  pageViews: number;
  productViews: number;
  searches: number;
  logins: number;
  views24h: number;
  topPages: { path: string; views: number }[];
  topProducts: { label: string; path: string; views: number }[];
  recentSearches: { term: string; count: number; lastAt: number }[];
  daily: { label: string; pageViews: number; searches: number }[];
};

const DAY_LABEL = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function summariseAnalytics(events: AnalyticsEvent[], days = 7): AnalyticsSummary {
  const now = Date.now();
  const dayStart = (value: number) => {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  };
  const buckets = Array.from({ length: days }, (_, index) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1 - index));
    return { start: start.getTime(), label: DAY_LABEL[start.getDay()], pageViews: 0, searches: 0 };
  });

  const pages = new Map<string, number>();
  const products = new Map<string, { label: string; path: string; views: number }>();
  const searches = new Map<string, { term: string; count: number; lastAt: number }>();
  let pageViews = 0;
  let productViews = 0;
  let searchCount = 0;
  let logins = 0;
  let views24h = 0;

  for (const event of events) {
    if (event.type === "page") {
      pageViews += 1;
      pages.set(event.path, (pages.get(event.path) ?? 0) + 1);
    } else if (event.type === "product") {
      productViews += 1;
      const entry = products.get(event.path) ?? { label: event.label, path: event.path, views: 0 };
      entry.views += 1;
      products.set(event.path, entry);
    } else if (event.type === "search") {
      searchCount += 1;
      const key = event.label.toLowerCase();
      const entry = searches.get(key) ?? { term: event.label, count: 0, lastAt: 0 };
      entry.count += 1;
      entry.lastAt = Math.max(entry.lastAt, event.at);
      searches.set(key, entry);
    } else if (event.type === "login") {
      logins += 1;
    }

    if (event.type === "page" && now - event.at < 24 * 60 * 60 * 1000) views24h += 1;

    const bucket = buckets.find((item) => dayStart(event.at) === item.start);
    if (bucket) {
      if (event.type === "page") bucket.pageViews += 1;
      if (event.type === "search") bucket.searches += 1;
    }
  }

  return {
    pageViews,
    productViews,
    searches: searchCount,
    logins,
    views24h,
    topPages: [...pages.entries()]
      .map(([path, views]) => ({ path, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 8),
    topProducts: [...products.values()].sort((a, b) => b.views - a.views).slice(0, 8),
    recentSearches: [...searches.values()].sort((a, b) => b.lastAt - a.lastAt).slice(0, 10),
    daily: buckets,
  };
}
