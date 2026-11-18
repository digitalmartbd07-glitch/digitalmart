"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Eraser,
  HardDrive,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { clearAnalytics } from "@/lib/analytics";
import {
  analyticsStorageStats,
  assetKey,
  clearBrowserCache,
  collectImageAssets,
  compressImage,
  compressInlineImages,
  isInlineAsset,
  measureImage,
  readOptimizedMetadata,
  restorableImageCount,
  restoreOptimizedImages,
  saveOptimizedImages,
  widthForKind,
  type ImageScan,
  type OptimizeOptions,
  type OptimizedMeta,
} from "@/lib/image-optimizer";
import { AdminCard } from "./ui";
import { cn } from "@/lib/utils";

type Message = { tone: "ok" | "warn" | "bad"; text: string };

const KIND_LABELS: Record<string, string> = {
  hero: "Hero",
  banner: "Banner",
  "product-banner": "Promo banner",
  product: "Product",
  logo: "Logo",
  favicon: "Favicon",
  post: "Post cover",
  team: "Team",
};

function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function messageTone(tone: Message["tone"]) {
  if (tone === "ok") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (tone === "warn") return "bg-amber-50 text-amber-700 ring-amber-200";
  return "bg-red-50 text-red-600 ring-red-200";
}

export function ImageOptimizer() {
  const [assets, setAssets] = useState<ImageScan[]>([]);
  const [meta, setMeta] = useState<Record<string, OptimizedMeta>>({});
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [message, setMessage] = useState<Message | null>(null);
  const [swState, setSwState] = useState<"checking" | "ready" | "unsupported">(() =>
    typeof navigator !== "undefined" && "serviceWorker" in navigator ? "checking" : "unsupported"
  );
  const [options, setOptions] = useState<OptimizeOptions>({
    productWidth: 640,
    bannerWidth: 1600,
    quality: 0.75,
    format: "webp",
  });

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let cancelled = false;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    navigator.serviceWorker.ready
      .then(() => {
        if (!cancelled) setSwState("ready");
      })
      .catch(() => {
        if (!cancelled) setSwState("unsupported");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const scan = useCallback(async () => {
    setScanning(true);
    setMessage(null);
    setMeta(readOptimizedMetadata());
    const found = collectImageAssets();
    const scanned: ImageScan[] = found.map((asset) => ({ ...asset, bytes: 0, width: 0, height: 0 }));
    setAssets(scanned);
    for (let index = 0; index < found.length; index += 1) {
      try {
        scanned[index] = { ...found[index], ...(await measureImage(found[index].url)) };
      } catch (error) {
        scanned[index] = {
          ...found[index],
          bytes: 0,
          width: 0,
          height: 0,
          error: error instanceof Error ? error.message : "Unreadable image",
        };
      }
      setAssets([...scanned]);
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void scan();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [scan]);

  const usable = assets.filter((asset) => !asset.error);
  const totalBytes = usable.reduce((sum, asset) => sum + asset.bytes, 0);
  const optimizedCount = assets.filter((asset) => {
    const key = assetKey(asset.url);
    return Boolean(key && meta[key]);
  }).length;
  const inlineCount = assets.filter((asset) => isInlineAsset(asset.url)).length;
  const blockedCount = assets.filter((asset) => asset.error).length;
  const optimizedKeys = restorableImageCount(meta);

  const optimize = async () => {
    if (busy || scanning) return;
    const targets = usable.filter((asset) => {
      if (!isInlineAsset(asset.url) && swState !== "ready") return false;
      const key = assetKey(asset.url);
      return Boolean(key && !meta[key]);
    });
    if (targets.length === 0) {
      setMessage({
        tone: "warn",
        text:
          swState === "ready"
            ? "No new images to compress — restore originals first to re-run."
            : "Allow service workers in this browser to optimize file images, or restore originals to re-run.",
      });
      return;
    }
    const pathTargets = targets.filter((asset) => !isInlineAsset(asset.url));
    const inlineTargets = targets.filter((asset) => isInlineAsset(asset.url));
    const confirmLines = [`Compress ${targets.length} images and store the lighter versions in this browser?`];
    if (inlineTargets.length > 0) {
      confirmLines.push(
        `${inlineTargets.length} inline upload${inlineTargets.length === 1 ? "" : "s"} will be rewritten in browser storage — keep a copy of the original files.`
      );
    }
    if (!window.confirm(confirmLines.join("\n\n"))) return;

    setBusy(true);
    setMessage(null);
    setProgress({ done: 0, total: targets.length });
    const entries: { url: string; blob: Blob; type: string; originalBytes: number }[] = [];

    for (let index = 0; index < pathTargets.length; index += 1) {
      const asset = pathTargets[index];
      try {
        const result = await compressImage(asset.url, {
          maxWidth: widthForKind(asset.kinds[0], options),
          quality: options.quality,
          format: options.format,
        });
        if (result.bytes < asset.bytes) {
          entries.push({ url: asset.url, blob: result.blob, type: result.type, originalBytes: asset.bytes });
        }
      } catch {
        /* keep the original when a file cannot be processed */
      }
      setProgress({ done: index + 1, total: targets.length });
    }

    let saved = 0;
    let before = 0;
    let after = 0;

    try {
      if (entries.length > 0) {
        const summary = await saveOptimizedImages(entries);
        saved += summary.saved;
        before += summary.before;
        after += summary.after;
      }
      if (inlineTargets.length > 0) {
        const summary = await compressInlineImages(
          inlineTargets.map((asset) => ({ url: asset.url, maxWidth: widthForKind(asset.kinds[0], options) })),
          { quality: options.quality, format: options.format },
          (done) => setProgress({ done: pathTargets.length + done, total: targets.length })
        );
        saved += summary.saved;
        before += summary.before;
        after += summary.after;
      }
    } catch {
      setBusy(false);
      setMessage({ tone: "bad", text: "Could not store the optimized images in this browser." });
      return;
    }

    if (saved === 0) {
      setBusy(false);
      setMessage({ tone: "warn", text: "Images did not get smaller — try a lower quality or width." });
      return;
    }

    setMessage({
      tone: "ok",
      text: `Optimized ${saved} image${saved === 1 ? "" : "s"} · ${formatBytes(before)} → ${formatBytes(
        after
      )}. Reloading with the lighter files…`,
    });
    window.setTimeout(() => window.location.reload(), 1600);
  };

  const restore = async () => {
    if (busy) return;
    if (
      !window.confirm(
        "Restore the original image files and remove the optimized copies from this browser? Inline uploads stay compressed."
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const removed = await restoreOptimizedImages();
      setMessage({
        tone: "ok",
        text: removed ? `Restored ${removed} original image${removed === 1 ? "" : "s"}. Reloading…` : "No optimized images to restore.",
      });
      if (removed) window.setTimeout(() => window.location.reload(), 1200);
      else setBusy(false);
    } catch {
      setBusy(false);
      setMessage({ tone: "bad", text: "Could not restore the original images." });
    }
  };

  return (
    <AdminCard
      title="Image optimizer"
      description="Compress product photos, hero slides, banners, logo and blog covers while keeping a controlled quality — lighter files make every page load faster."
      action={
        <div className="flex items-center gap-2">
          {optimizedKeys > 0 && (
            <button
              type="button"
              onClick={() => void restore()}
              disabled={busy || scanning}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:border-red-200 hover:text-red-600 disabled:opacity-60"
            >
              <RotateCcw size={12} /> Restore originals
            </button>
          )}
          <button
            type="button"
            onClick={() => void scan()}
            disabled={scanning || busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
          >
            <RefreshCw size={12} className={scanning ? "animate-spin" : ""} /> {scanning ? "Scanning…" : "Rescan"}
          </button>
        </div>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Unique images</p>
          <p className="mt-1 font-display text-[18px] font-extrabold text-ink-900">{assets.length}</p>
          <p className="text-[10.5px] text-ink-400">Across products, banners &amp; content</p>
        </div>
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Served weight</p>
          <p className="mt-1 font-display text-[18px] font-extrabold text-ink-900">{scanning ? "…" : formatBytes(totalBytes)}</p>
          <p className="text-[10.5px] text-ink-400">Files the storefront loads today</p>
        </div>
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Optimized</p>
          <p className="mt-1 font-display text-[18px] font-extrabold text-emerald-600">{optimizedCount}</p>
          <p className="text-[10.5px] text-ink-400">Served from the local image cache</p>
        </div>
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Skipped</p>
          <p className="mt-1 font-display text-[18px] font-extrabold text-ink-900">{blockedCount}</p>
          <p className="text-[10.5px] text-ink-400">Unreadable or blocked files</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5">
        <label className="block">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">Product width</span>
          <select
            value={options.productWidth}
            onChange={(event) => setOptions((current) => ({ ...current, productWidth: Number(event.target.value) }))}
            className="field mt-1 h-9 w-[120px] py-0 text-[12px]"
          >
            {[480, 640, 800, 1000].map((width) => (
              <option key={width} value={width}>
                {width} px
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">Banner width</span>
          <select
            value={options.bannerWidth}
            onChange={(event) => setOptions((current) => ({ ...current, bannerWidth: Number(event.target.value) }))}
            className="field mt-1 h-9 w-[120px] py-0 text-[12px]"
          >
            {[1280, 1600, 1920].map((width) => (
              <option key={width} value={width}>
                {width} px
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">Quality</span>
          <select
            value={options.quality}
            onChange={(event) => setOptions((current) => ({ ...current, quality: Number(event.target.value) }))}
            className="field mt-1 h-9 w-[130px] py-0 text-[12px]"
          >
            {[
              { value: 0.65, label: "Lower · 65%" },
              { value: 0.75, label: "Balanced · 75%" },
              { value: 0.85, label: "High · 85%" },
            ].map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">Format</span>
          <select
            value={options.format}
            onChange={(event) =>
              setOptions((current) => ({ ...current, format: event.target.value === "jpeg" ? "jpeg" : "webp" }))
            }
            className="field mt-1 h-9 w-[120px] py-0 text-[12px]"
          >
            <option value="webp">WebP (best)</option>
            <option value="jpeg">JPEG</option>
          </select>
        </label>
        <div className="ml-auto flex flex-wrap items-center gap-2 pb-0.5">
          <span className="text-[10.5px] text-ink-500">
            {scanning
              ? "Measuring image sizes…"
              : `${usable.length} readable image${usable.length === 1 ? "" : "s"}${
                  inlineCount > 0 ? ` · ${inlineCount} inline upload${inlineCount === 1 ? "" : "s"}` : ""
                }`}
          </span>
          <button
            type="button"
            onClick={() => void optimize()}
            disabled={scanning || busy || usable.length === 0 || (swState === "unsupported" && inlineCount === 0)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white transition hover:from-brand-800 hover:to-brand-700 disabled:opacity-60"
          >
            <ImageIcon size={13} /> {busy ? `Compressing ${progress.done}/${progress.total}…` : "Compress & apply"}
          </button>
        </div>
      </div>

      {busy && progress.total > 0 && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all"
            style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
          />
        </div>
      )}

      {swState === "unsupported" && (
        <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          This browser has service workers blocked, so optimized images cannot be served. Allow service workers (or use
          HTTPS/localhost) and reload.
        </p>
      )}

      {message && (
        <p className={cn("mt-3 flex items-start gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold ring-1", messageTone(message.tone))}>
          {message.tone === "ok" ? (
            <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          )}
          {message.text}
        </p>
      )}

      <div className="mt-3 max-h-[320px] space-y-2 overflow-y-auto pr-1">
        {!scanning && assets.length === 0 && (
          <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
            No saved images found yet — add products, a logo or a homepage banner first.
          </p>
        )}
        {assets.map((asset) => {
          const key = assetKey(asset.url);
          const optimized = key ? meta[key] : undefined;
          return (
            <div key={asset.url} className="flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2">
              {asset.error ? (
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-100 text-ink-400">
                  <ImageIcon size={14} />
                </span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview of admin-supplied image URLs
                <img src={asset.url} alt="" className="h-9 w-9 shrink-0 rounded-lg border border-ink-100 object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-bold text-ink-900">{asset.label}</p>
                <p className="text-[10.5px] text-ink-400">
                  {asset.width && asset.height ? `${asset.width} × ${asset.height} px` : "Dimensions unavailable"}
                  {asset.usages > 1 ? ` · used in ${asset.usages} places` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {asset.kinds.slice(0, 2).map((kind) => (
                  <span key={kind} className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[9px] font-bold text-ink-500">
                    {KIND_LABELS[kind] ?? kind}
                  </span>
                ))}
                {isInlineAsset(asset.url) && (
                  <span className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[9px] font-bold text-ink-500">Inline</span>
                )}
                {optimized && (
                  <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600">Optimized</span>
                )}
                <span
                  className={cn(
                    "w-16 text-right text-[11.5px] font-bold",
                    asset.error ? "text-red-500" : optimized ? "text-emerald-600" : asset.bytes > 300 * 1024 ? "text-amber-600" : "text-ink-700"
                  )}
                >
                  {asset.error ? "Blocked" : formatBytes(optimized ? optimized.bytes : asset.bytes)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
        <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-500" />
        File images are compressed once into the browser image cache and served for the same URL, so records stay
        untouched — Restore originals brings them back any time. Inline uploads are rewritten inside browser storage
        (they also shrink localStorage), so keep a copy of those original files.
      </p>
    </AdminCard>
  );
}

export function PerformanceCleanup({ onCleared }: { onCleared?: () => void }) {
  const [stats, setStats] = useState({ events: 0, chars: 0, presence: 0 });
  const [busy, setBusy] = useState<"tracking" | "cache" | "all" | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const refresh = useCallback(() => setStats(analyticsStorageStats()), []);

  useEffect(() => {
    const timer = window.setTimeout(refresh, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const clearTracking = () => {
    clearAnalytics();
    try {
      window.localStorage.removeItem("dm_analytics_presence_v1");
    } catch {
      /* storage blocked */
    }
    refresh();
    setMessage({
      tone: "ok",
      text: "Visitor history cleared. The storefront no longer parses old tracking data on every page view.",
    });
    onCleared?.();
  };

  const runClear = async (mode: "tracking" | "cache" | "all") => {
    if (busy) return;
    const prompt =
      mode === "tracking"
        ? "Clear visitor analytics and live-tab history? Products, orders, content and settings stay untouched."
        : mode === "cache"
          ? "Clear the browser Cache Storage for this site? The next visit may download files again."
          : "Clear visitor history and browser caches? Products, orders, content and settings stay untouched.";
    if (!window.confirm(prompt)) return;

    setBusy(mode);
    setMessage(null);
    try {
      if (mode === "tracking" || mode === "all") clearTracking();
      if (mode === "cache" || mode === "all") {
        const removed = await clearBrowserCache();
        setMessage({
          tone: "ok",
          text: removed
            ? `Cleared ${removed} cache storage bucket${removed === 1 ? "" : "s"}. Stored tracking and cached files no longer weigh on this browser.`
            : "No browser cache buckets were stored for this site.",
        });
      }
      onCleared?.();
    } catch {
      setMessage({ tone: "bad", text: "Could not clear the browser cache — it may be blocked by the browser." });
    } finally {
      setBusy(null);
    }
  };

  return (
    <AdminCard
      title="Clear data & cache"
      description="Remove stored tracking and cached files so the storefront stays light. Clearing history also makes every page view cheaper to record."
      action={
        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
        >
          <RefreshCw size={12} /> Refresh
        </button>
      }
    >
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-900 text-white">
            <Database size={14} />
          </span>
          <p className="mt-2 font-display text-[18px] font-extrabold text-ink-900">{stats.events}</p>
          <p className="text-[11px] font-bold text-ink-700">Analytics events</p>
          <p className="text-[10.5px] text-ink-400">{formatBytes(stats.chars)} stored in this browser</p>
        </div>
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-900 text-white">
            <Activity size={14} />
          </span>
          <p className="mt-2 font-display text-[18px] font-extrabold text-ink-900">{stats.presence}</p>
          <p className="text-[11px] font-bold text-ink-700">Live tab records</p>
          <p className="text-[10.5px] text-ink-400">Presence entries used by the visitor counter</p>
        </div>
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-900 text-white">
            <HardDrive size={14} />
          </span>
          <p className="mt-2 font-display text-[18px] font-extrabold text-ink-900">Cache</p>
          <p className="text-[11px] font-bold text-ink-700">Browser Cache Storage</p>
          <p className="text-[10.5px] text-ink-400">Cached assets for this origin</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void runClear("tracking")}
          disabled={busy !== null}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
        >
          <Trash2 size={13} className="text-brand-600" /> Clear visitor history
        </button>
        <button
          type="button"
          onClick={() => void runClear("cache")}
          disabled={busy !== null}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
        >
          <Eraser size={13} className="text-brand-600" /> Clear browser cache
        </button>
        <button
          type="button"
          onClick={() => void runClear("all")}
          disabled={busy !== null}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white transition hover:from-brand-800 hover:to-brand-700 disabled:opacity-60"
        >
          <Trash2 size={13} /> {busy === "all" ? "Clearing…" : "Clear everything"}
        </button>
      </div>

      {message && (
        <p className={cn("mt-3 flex items-start gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold ring-1", messageTone(message.tone))}>
          {message.tone === "ok" ? (
            <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          )}
          {message.text}
        </p>
      )}

      <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
        This only removes tracking history and cached assets. Products, categories, orders, page content and store settings
        are never deleted.
      </p>
    </AdminCard>
  );
}
