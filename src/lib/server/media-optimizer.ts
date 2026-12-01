import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { revalidateTag } from "next/cache";
import { isCloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";
import { getMongoClient, isMongoConfigured } from "@/lib/mongodb";

const DB_NAME = process.env.MONGODB_DB || "digitalmart";
const PUBLIC_DIR = path.join(process.cwd(), "public");
const BACKUP_DIR = path.join(process.cwd(), ".media-backup");
const UPLOAD_DIR = path.join(PUBLIC_DIR, "uploads", "media");
const IMAGE_CACHE_DIR = path.join(process.cwd(), ".next", "cache", "images");

const DOC_LABELS: Record<string, string> = {
  main: "Content (homepage, pages, posts, reviews)",
  settings: "Store settings (popups, logo, footer)",
  catalog: "Catalogue (products & categories)",
};
const DOC_COLLECTIONS: Record<string, string> = {
  main: "site_content",
  settings: "site_content",
  catalog: "catalog",
};

const EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"]);

function targetWidth(relative: string) {
  if (relative.includes("/hero/")) return 1920;
  if (relative.includes("brand")) return 1024;
  if (relative.includes("popups")) return 1200;
  if (relative.includes("payment")) return 900;
  return 1000;
}

export type LocalFile = {
  relative: string;
  bytes: number;
  width?: number;
  height?: number;
  targetWidth: number;
  oversized: boolean;
};

export type InlineMedia = { path: string; bytes: number };

export type DocScan = { id: string; label: string; items: InlineMedia[]; bytes: number };

export type OptimizeReport = {
  generatedAt: string;
  mongoConfigured: boolean;
  cloudinaryConfigured: boolean;
  docs: DocScan[];
  inlineBytes: number;
  inlineCount: number;
  local: { files: number; bytes: number; oversized: LocalFile[] };
  hasBackup: boolean;
  lastRun: { at: string; savedBytes: number; files: number; inline: number } | null;
};

async function walk(dir: string, out: string[] = []): Promise<string[]> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith(".")) continue;
      await walk(full, out);
    } else if (EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

function collectInline(value: unknown, trail: string, out: InlineMedia[]) {
  if (typeof value === "string") {
    if (!value.startsWith("data:image/")) return;
    const comma = value.indexOf(",");
    const payload = comma >= 0 ? value.slice(comma + 1) : "";
    out.push({ path: trail || "image", bytes: Math.round((payload.length * 3) / 4) });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectInline(item, `${trail}[${index}]`, out));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      collectInline(child, trail ? `${trail}.${key}` : key, out);
    }
  }
}

function collectInlineValues(value: unknown, out: Set<string>) {
  if (typeof value === "string") {
    if (value.startsWith("data:image/")) out.add(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectInlineValues(item, out));
    return;
  }
  if (value && typeof value === "object") {
    Object.values(value as Record<string, unknown>).forEach((child) => collectInlineValues(child, out));
  }
}

function replaceInline(value: unknown, mapping: Map<string, string>): unknown {
  if (typeof value === "string") return mapping.get(value) ?? value;
  if (Array.isArray(value)) return value.map((item) => replaceInline(item, mapping));
  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      next[key] = replaceInline(child, mapping);
    }
    return next;
  }
  return value;
}

type StoredDoc = { id: string; collection: string; data: Record<string, unknown>; updatedAt: string };
type StoredDocRecord = { _id: string; data?: Record<string, unknown>; updatedAt?: string };

async function readDocs(): Promise<StoredDoc[]> {
  if (!isMongoConfigured) return [];
  const client = await getMongoClient();
  const db = client.db(DB_NAME);
  const docs: StoredDoc[] = [];
  for (const [id, collection] of Object.entries(DOC_COLLECTIONS)) {
    const doc = await db.collection<StoredDocRecord>(collection).findOne({ _id: id });
    if (doc?.data) docs.push({ id, collection, data: doc.data, updatedAt: doc.updatedAt ?? "" });
  }
  return docs;
}

async function readLastRun() {
  try {
    const raw = await fs.readFile(path.join(BACKUP_DIR, "last-run.json"), "utf8");
    const parsed = JSON.parse(raw) as { at?: string; savedBytes?: number; files?: number; inline?: number };
    if (!parsed.at) return null;
    return { at: parsed.at, savedBytes: parsed.savedBytes ?? 0, files: parsed.files ?? 0, inline: parsed.inline ?? 0 };
  } catch {
    return null;
  }
}

export async function scanMedia(): Promise<OptimizeReport> {
  const docs = await readDocs();
  const docScans: DocScan[] = docs.map((doc) => {
    const items: InlineMedia[] = [];
    collectInline(doc.data, "", items);
    return {
      id: doc.id,
      label: DOC_LABELS[doc.id] ?? doc.id,
      items,
      bytes: items.reduce((sum, item) => sum + item.bytes, 0),
    };
  });

  const files = await walk(PUBLIC_DIR);
  const localFiles: LocalFile[] = [];
  let total = 0;
  for (const filePath of files) {
    const stats = await fs.stat(filePath);
    if (stats.size === 0) continue;
    const relative = `/${path.relative(PUBLIC_DIR, filePath).replace(/\\/g, "/")}`;
    total += stats.size;
    const ext = path.extname(filePath).toLowerCase();
    let width: number | undefined;
    let height: number | undefined;
    if (ext !== ".svg" && ext !== ".gif") {
      try {
        const meta = await sharp(filePath).metadata();
        width = meta.width;
        height = meta.height;
      } catch {
        /* unreadable file — still counted in the total */
      }
    }
    localFiles.push({
      relative,
      bytes: stats.size,
      width,
      height,
      targetWidth: targetWidth(relative),
      oversized: Boolean((width && width > targetWidth(relative) * 1.15) || stats.size > 250 * 1024),
    });
  }

  const hasBackup = await fs
    .access(path.join(BACKUP_DIR, "last-run.json"))
    .then(() => true)
    .catch(() => false);

  return {
    generatedAt: new Date().toISOString(),
    mongoConfigured: isMongoConfigured,
    cloudinaryConfigured: isCloudinaryConfigured,
    docs: docScans,
    inlineBytes: docScans.reduce((sum, doc) => sum + doc.bytes, 0),
    inlineCount: docScans.reduce((sum, doc) => sum + doc.items.length, 0),
    local: { files: localFiles.length, bytes: total, oversized: localFiles.filter((file) => file.oversized).slice(0, 12) },
    hasBackup,
    lastRun: await readLastRun(),
  };
}

async function writeLocal(buffer: Buffer) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const hash = crypto.createHash("sha1").update(buffer).digest("hex").slice(0, 16);
  const name = `${hash}.webp`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return `/uploads/media/${name}`;
}

async function hostInlineImage(buffer: Buffer, quality: number) {
  const optimized = await sharp(buffer)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality, effort: 4 })
    .toBuffer();
  const url = isCloudinaryConfigured
    ? await uploadToCloudinary(new Blob([new Uint8Array(optimized)], { type: "image/webp" }), "digitalmart/media")
    : await writeLocal(optimized);
  return { url, bytes: optimized.length };
}

async function compressLocalFile(filePath: string, relative: string, backupDir: string) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".svg" || ext === ".gif") return null;
  try {
    const source = await fs.readFile(filePath);
    let pipeline = sharp(source).rotate().resize({ width: targetWidth(relative), withoutEnlargement: true });
    if (ext === ".png") pipeline = pipeline.png({ compressionLevel: 9, effort: 10, palette: true, quality: 82 });
    else if (ext === ".jpg" || ext === ".jpeg") pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true });
    else if (ext === ".webp") pipeline = pipeline.webp({ quality: 82, effort: 4 });
    else if (ext === ".avif") pipeline = pipeline.avif({ quality: 55, effort: 4 });
    else return null;
    const output = await pipeline.toBuffer();
    if (output.length >= source.length * 0.95) return null;
    const backupPath = path.join(backupDir, relative.replace(/^\//, ""));
    await fs.mkdir(path.dirname(backupPath), { recursive: true });
    await fs.writeFile(backupPath, source);
    await fs.writeFile(filePath, output);
    return { before: source.length, after: output.length };
  } catch {
    return null;
  }
}

export async function optimizeMedia(options: { quality?: number } = {}) {
  const quality = Math.min(95, Math.max(50, Math.round(options.quality ?? 82)));
  const docs = await readDocs();
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const docBackup = path.join(BACKUP_DIR, `docs-${stamp}.json`);
  const filesBackup = path.join(BACKUP_DIR, `files-${stamp}`);
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  if (docs.length > 0) {
    await fs.writeFile(
      docBackup,
      JSON.stringify(docs.map((doc) => ({ id: doc.id, collection: doc.collection, data: doc.data })))
    );
  }

  let inlineOptimized = 0;
  let inlineBefore = 0;
  let inlineAfter = 0;
  let docsChanged = 0;
  let hostedToCloudinary = false;

  if (isMongoConfigured) {
    const client = await getMongoClient();
    for (const doc of docs) {
      const values = new Set<string>();
      collectInlineValues(doc.data, values);
      if (values.size === 0) continue;
      const mapping = new Map<string, string>();
      for (const dataUrl of values) {
        try {
          const buffer = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
          const hosted = await hostInlineImage(buffer, quality);
          mapping.set(dataUrl, hosted.url);
          inlineOptimized += 1;
          inlineBefore += buffer.length;
          inlineAfter += hosted.bytes;
          hostedToCloudinary ||= isCloudinaryConfigured;
        } catch {
          /* leave images that cannot be decoded untouched */
        }
      }
      if (mapping.size === 0) continue;
      await client
        .db(DB_NAME)
        .collection<StoredDocRecord>(doc.collection)
        .updateOne(
          { _id: doc.id },
          { $set: { data: replaceInline(doc.data, mapping) as Record<string, unknown>, updatedAt: new Date().toISOString() } }
        );
      docsChanged += 1;
    }
  }

  let fileCount = 0;
  let fileBefore = 0;
  let fileAfter = 0;
  for (const filePath of await walk(PUBLIC_DIR)) {
    const relative = `/${path.relative(PUBLIC_DIR, filePath).replace(/\\/g, "/")}`;
    const result = await compressLocalFile(filePath, relative, filesBackup);
    if (!result) continue;
    fileCount += 1;
    fileBefore += result.before;
    fileAfter += result.after;
  }

  await fs.rm(IMAGE_CACHE_DIR, { recursive: true, force: true }).catch(() => {});

  if (docsChanged > 0) {
    try {
      revalidateTag("content", "max");
      revalidateTag("settings", "max");
      revalidateTag("catalog", "max");
    } catch {
      /* cache tags are not available in every runtime — pages still refresh on load */
    }
  }

  const summary = {
    ok: true,
    at: new Date().toISOString(),
    inline: inlineOptimized,
    files: fileCount,
    savedBytes: Math.max(0, inlineBefore - inlineAfter) + Math.max(0, fileBefore - fileAfter),
    inlineBefore,
    inlineAfter,
    fileBefore,
    fileAfter,
    cloudinary: hostedToCloudinary,
    docsChanged,
  };
  await fs.writeFile(path.join(BACKUP_DIR, "last-run.json"), JSON.stringify({ ...summary, stamp }));
  return summary;
}

export async function restoreMedia() {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(BACKUP_DIR);
  } catch {
    return { ok: false, restored: 0, message: "No backup found — nothing to restore." };
  }
  const docBackups = entries.filter((name) => name.startsWith("docs-") && name.endsWith(".json")).sort();
  const fileBackups = entries.filter((name) => name.startsWith("files-")).sort();
  if (docBackups.length === 0 && fileBackups.length === 0) {
    return { ok: false, restored: 0, message: "No backup found — nothing to restore." };
  }

  let restoredDocs = 0;
  const latestDocs = docBackups.at(-1);
  if (latestDocs && isMongoConfigured) {
    const snapshot = JSON.parse(await fs.readFile(path.join(BACKUP_DIR, latestDocs), "utf8")) as {
      id: string;
      collection: string;
      data: Record<string, unknown>;
    }[];
    const client = await getMongoClient();
    for (const doc of snapshot) {
      await client
        .db(DB_NAME)
        .collection<StoredDocRecord>(doc.collection)
        .updateOne({ _id: doc.id }, { $set: { data: doc.data, updatedAt: new Date().toISOString() } });
      restoredDocs += 1;
    }
  }

  let restoredFiles = 0;
  const latestFiles = fileBackups.at(-1);
  if (latestFiles) {
    const sourceRoot = path.join(BACKUP_DIR, latestFiles);
    for (const filePath of await walk(sourceRoot)) {
      const relative = path.relative(sourceRoot, filePath);
      const target = path.join(PUBLIC_DIR, relative);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.copyFile(filePath, target);
      restoredFiles += 1;
    }
  }

  await Promise.all((docBackups.at(-1) ? [path.join(BACKUP_DIR, docBackups.at(-1)!)] : []).map((p) => fs.rm(p, { force: true })));
  if (latestFiles) await fs.rm(path.join(BACKUP_DIR, latestFiles), { recursive: true, force: true });
  await fs.rm(path.join(BACKUP_DIR, "last-run.json"), { force: true });

  try {
    revalidateTag("content", "max");
    revalidateTag("settings", "max");
    revalidateTag("catalog", "max");
  } catch {
    /* ignore */
  }
  await fs.rm(IMAGE_CACHE_DIR, { recursive: true, force: true }).catch(() => {});

  return {
    ok: restoredDocs + restoredFiles > 0,
    restoredDocs,
    restoredFiles,
    message:
      restoredDocs + restoredFiles > 0
        ? `Restored ${restoredDocs} database document${restoredDocs === 1 ? "" : "s"} and ${restoredFiles} image file${restoredFiles === 1 ? "" : "s"}.`
        : "Nothing to restore.",
  };
}
