import { CATALOG_STORAGE_KEY, type CatalogState } from "@/lib/catalog";
import { CONTENT_STORAGE_KEY, type ContentState } from "@/lib/content";
import { SETTINGS_STORAGE_KEY, type SiteSettings } from "@/lib/site-settings";

export type ImageKind = "product" | "product-banner" | "logo" | "favicon" | "banner" | "hero" | "post" | "team";

export type ImageAsset = {
  url: string;
  label: string;
  kinds: ImageKind[];
  usages: number;
};

export type ImageScan = ImageAsset & {
  bytes: number;
  width: number;
  height: number;
  error?: string;
};

export type OptimizeOptions = {
  productWidth: number;
  bannerWidth: number;
  quality: number;
  format: "webp" | "jpeg";
};

export type OptimizedImage = {
  blob: Blob;
  bytes: number;
  width: number;
  height: number;
  type: string;
};

export type OptimizedMeta = { bytes: number; originalBytes: number; at: number };

export const BANNER_KINDS: ImageKind[] = ["hero", "banner", "product-banner", "post"];

const DB_NAME = "dm-optimized-images";
const STORE = "images";
const META_KEY = "dm_image_optimized_v1";

export function optimizedKey(url: string): string | null {
  if (!url || url.startsWith("data:") || url.startsWith("blob:") || url.startsWith("idb:")) return null;
  try {
    const resolved = new URL(url, window.location.origin);
    if (resolved.origin !== window.location.origin) return null;
    return resolved.pathname;
  } catch {
    return null;
  }
}

function hashText(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function assetKey(url: string): string | null {
  if (url.startsWith("data:image/")) return `inline:${hashText(url)}`;
  return optimizedKey(url);
}

export function isInlineAsset(url: string) {
  return url.startsWith("data:image/");
}

export function collectImageAssets(): ImageAsset[] {
  if (typeof window === "undefined") return [];
  const assets = new Map<string, ImageAsset>();
  const add = (url: string | undefined, label: string, kind: ImageKind) => {
    const value = (url ?? "").trim();
    if (!value || value.startsWith("blob:") || value.startsWith("idb:")) return;
    const existing = assets.get(value);
    if (existing) {
      existing.usages += 1;
      if (!existing.kinds.includes(kind)) existing.kinds.push(kind);
      return;
    }
    assets.set(value, { url: value, label, kinds: [kind], usages: 1 });
  };

  const catalog = readJson<CatalogState>(CATALOG_STORAGE_KEY);
  for (const product of catalog?.products ?? []) {
    for (const image of product.images ?? []) add(image, product.name, "product");
    if (product.banner?.image) add(product.banner.image, `${product.name} — promo banner`, "product-banner");
  }

  const settings = readJson<SiteSettings>(SETTINGS_STORAGE_KEY);
  if (settings?.identity) {
    add(settings.identity.logoUrl, "Store logo", "logo");
    add(settings.identity.faviconUrl, "Favicon", "favicon");
    add(settings.identity.banner?.image, "Global announcement banner", "banner");
  }

  const content = readJson<ContentState>(CONTENT_STORAGE_KEY);
  for (const row of content?.rows ?? []) {
    if (row.type === "hero") {
      for (const slide of row.slides) {
        add(slide.image, `Hero slide — ${slide.title || slide.eyebrow || "Untitled"}`, "hero");
      }
    } else if (row.type === "banner") {
      add(row.image, `Banner — ${row.caption || row.eyebrow || "Homepage"}`, "banner");
    }
  }
  for (const post of content?.posts ?? []) add(post.cover, `Post cover — ${post.title}`, "post");
  for (const member of content?.team ?? []) add(member.image, `Team — ${member.name}`, "team");

  return [...assets.values()].sort((a, b) => b.usages - a.usages);
}

export function widthForKind(kind: ImageKind, options: OptimizeOptions) {
  if (kind === "favicon") return 128;
  if (kind === "logo" || kind === "team") return Math.min(512, options.productWidth);
  return BANNER_KINDS.includes(kind) ? options.bannerWidth : options.productWidth;
}

export async function measureImage(url: string) {
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error("Not an image file");
  const bitmap = await createImageBitmap(blob);
  const size = { bytes: blob.size, width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

export async function compressImage(
  url: string,
  options: { maxWidth: number; quality: number; format: "webp" | "jpeg" }
): Promise<OptimizedImage> {
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error("Not an image file");

  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, options.maxWidth / Math.max(1, bitmap.width));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Canvas is not available");
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  if (options.format === "jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const type = options.format === "webp" ? "image/webp" : "image/jpeg";
  const compressed = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, options.quality));
  if (!compressed) throw new Error(`${options.format.toUpperCase()} export is not supported in this browser`);
  return { blob: compressed, bytes: compressed.size, width, height, type };
}

export function readOptimizedMetadata(): Record<string, OptimizedMeta> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(META_KEY);
    return raw ? (JSON.parse(raw) as Record<string, OptimizedMeta>) : {};
  } catch {
    return {};
  }
}

export async function saveOptimizedImages(
  entries: { url: string; blob: Blob; type: string; originalBytes: number }[]
): Promise<{ saved: number; before: number; after: number }> {
  const db = await openDb();
  const meta = readOptimizedMetadata();
  let saved = 0;
  let before = 0;
  let after = 0;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    for (const entry of entries) {
      const key = optimizedKey(entry.url);
      if (!key) continue;
      store.put({ blob: entry.blob, type: entry.type, at: Date.now() }, key);
      meta[key] = { bytes: entry.blob.size, originalBytes: entry.originalBytes, at: Date.now() };
      saved += 1;
      before += entry.originalBytes;
      after += entry.blob.size;
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  return { saved, before, after };
}

const INLINE_PREFIX = "inline:";

type InlinePlacement = { url: string; label: string; kind: ImageKind; set: (next: string) => void };

function inlinePlacements() {
  const catalog = readJson<CatalogState>(CATALOG_STORAGE_KEY);
  const settings = readJson<Partial<SiteSettings>>(SETTINGS_STORAGE_KEY);
  const content = readJson<ContentState>(CONTENT_STORAGE_KEY);
  const placements: InlinePlacement[] = [];

  for (const product of catalog?.products ?? []) {
    (product.images ?? []).forEach((image, index) => {
      if (!isInlineAsset(image)) return;
      placements.push({
        url: image,
        label: product.name,
        kind: "product",
        set: (next) => {
          product.images[index] = next;
        },
      });
    });
    const bannerImage = product.banner?.image;
    if (bannerImage && isInlineAsset(bannerImage)) {
      placements.push({
        url: bannerImage,
        label: `${product.name} — promo banner`,
        kind: "product-banner",
        set: (next) => {
          if (product.banner) product.banner.image = next;
        },
      });
    }
  }

  const identity = settings?.identity;
  if (identity) {
    if (isInlineAsset(identity.logoUrl)) {
      placements.push({ url: identity.logoUrl, label: "Store logo", kind: "logo", set: (next) => (identity.logoUrl = next) });
    }
    if (isInlineAsset(identity.faviconUrl)) {
      placements.push({
        url: identity.faviconUrl,
        label: "Favicon",
        kind: "favicon",
        set: (next) => (identity.faviconUrl = next),
      });
    }
    if (identity.banner && isInlineAsset(identity.banner.image)) {
      placements.push({
        url: identity.banner.image,
        label: "Global announcement banner",
        kind: "banner",
        set: (next) => {
          if (identity.banner) identity.banner.image = next;
        },
      });
    }
  }

  for (const item of settings?.footer?.membership ?? []) {
    if (!isInlineAsset(item.image)) continue;
    placements.push({
      url: item.image,
      label: `Membership — ${item.label}`,
      kind: "banner",
      set: (next) => {
        item.image = next;
      },
    });
  }

  for (const row of content?.rows ?? []) {
    if (row.type === "hero") {
      for (const slide of row.slides) {
        if (!isInlineAsset(slide.image)) continue;
        placements.push({
          url: slide.image,
          label: `Hero slide — ${slide.title || slide.eyebrow || "Untitled"}`,
          kind: "hero",
          set: (next) => {
            slide.image = next;
          },
        });
      }
    } else if (row.type === "banner" && isInlineAsset(row.image)) {
      placements.push({
        url: row.image,
        label: `Banner — ${row.caption || row.eyebrow || "Homepage"}`,
        kind: "banner",
        set: (next) => {
          row.image = next;
        },
      });
    }
  }
  for (const post of content?.posts ?? []) {
    if (!isInlineAsset(post.cover)) continue;
    placements.push({
      url: post.cover,
      label: `Post cover — ${post.title}`,
      kind: "post",
      set: (next) => {
        post.cover = next;
      },
    });
  }
  for (const member of content?.team ?? []) {
    if (!isInlineAsset(member.image)) continue;
    placements.push({
      url: member.image,
      label: `Team — ${member.name}`,
      kind: "team",
      set: (next) => {
        member.image = next;
      },
    });
  }

  return { placements, catalog, settings, content };
}

export function collectInlineAssets(): ImageAsset[] {
  if (typeof window === "undefined") return [];
  const assets = new Map<string, ImageAsset>();
  for (const placement of inlinePlacements().placements) {
    const existing = assets.get(placement.url);
    if (existing) {
      existing.usages += 1;
      if (!existing.kinds.includes(placement.kind)) existing.kinds.push(placement.kind);
      continue;
    }
    assets.set(placement.url, { url: placement.url, label: placement.label, kinds: [placement.kind], usages: 1 });
  }
  return [...assets.values()].sort((a, b) => b.usages - a.usages);
}

export async function compressInlineImages(
  items: { url: string; maxWidth: number }[],
  options: { quality: number; format: "webp" | "jpeg" },
  onProgress?: (done: number, total: number) => void
): Promise<{ saved: number; before: number; after: number }> {
  const { placements, catalog, settings, content } = inlinePlacements();
  const meta = readOptimizedMetadata();
  let saved = 0;
  let before = 0;
  let after = 0;

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    try {
      const result = await compressImage(item.url, {
        maxWidth: item.maxWidth,
        quality: options.quality,
        format: options.format,
      });
      const dataUrl = await blobToDataUrl(result.blob);
      if (dataUrl.length < item.url.length) {
        let applied = false;
        for (const placement of placements) {
          if (placement.url !== item.url) continue;
          placement.set(dataUrl);
          applied = true;
        }
        if (applied) {
          const payload = item.url.slice(item.url.indexOf(",") + 1);
          const originalBytes = Math.max(0, Math.round((payload.length * 3) / 4));
          meta[`${INLINE_PREFIX}${hashText(dataUrl)}`] = { bytes: result.bytes, originalBytes, at: Date.now() };
          saved += 1;
          before += originalBytes;
          after += result.bytes;
        }
      }
    } catch {
      /* keep the original when a file cannot be processed */
    }
    onProgress?.(index + 1, items.length);
  }

  if (saved > 0) {
    if (catalog) window.localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(catalog));
    if (content) window.localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(content));
    if (settings) window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  }

  return { saved, before, after };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function restorableImageCount(meta: Record<string, OptimizedMeta>) {
  return Object.keys(meta).filter((key) => !key.startsWith(INLINE_PREFIX)).length;
}

export async function restoreOptimizedImages(): Promise<number> {
  const meta = readOptimizedMetadata();
  const pathKeys = Object.keys(meta).filter((key) => !key.startsWith(INLINE_PREFIX));
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  for (const key of pathKeys) delete meta[key];
  if (Object.keys(meta).length === 0) window.localStorage.removeItem(META_KEY);
  else window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  return pathKeys.length;
}

export function analyticsStorageStats() {
  if (typeof window === "undefined") return { events: 0, chars: 0, presence: 0 };
  let events = 0;
  let presence = 0;
  let chars = 0;
  try {
    const raw = window.localStorage.getItem("dm_analytics_events_v1");
    if (raw) {
      chars += raw.length;
      const parsed = JSON.parse(raw);
      events = Array.isArray(parsed) ? parsed.length : 0;
    }
    const live = window.localStorage.getItem("dm_analytics_presence_v1");
    if (live) {
      chars += live.length;
      const parsed = JSON.parse(live);
      presence = parsed && typeof parsed === "object" ? Object.keys(parsed).length : 0;
    }
  } catch {
    /* unreadable storage */
  }
  return { events, chars, presence };
}

export async function clearBrowserCache() {
  if (typeof window === "undefined" || !("caches" in window)) return 0;
  const keys = await window.caches.keys();
  await Promise.all(keys.map((key) => window.caches.delete(key)));
  return keys.length;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
