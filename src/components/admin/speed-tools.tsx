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
  Zap,
} from "lucide-react";
import { clearAnalytics } from "@/lib/analytics";
import { analyticsStorageStats, clearBrowserCache } from "@/lib/image-optimizer";
import { AdminCard } from "./ui";
import { cn } from "@/lib/utils";

type Message = { tone: "ok" | "warn" | "bad"; text: string };

type OptimizeReport = {
  mongoConfigured: boolean;
  cloudinaryConfigured: boolean;
  docs: { id: string; label: string; items: { path: string; bytes: number }[]; bytes: number }[];
  inlineBytes: number;
  inlineCount: number;
  local: {
    files: number;
    bytes: number;
    oversized: { relative: string; bytes: number; width?: number; height?: number; targetWidth: number }[];
  };
  hasBackup: boolean;
  lastRun: { at: string; savedBytes: number; files: number; inline: number } | null;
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
  const [report, setReport] = useState<OptimizeReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"optimize" | "restore" | null>(null);
  const [quality, setQuality] = useState(82);
  const [message, setMessage] = useState<Message | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/optimize", { cache: "no-store" });
      if (!response.ok) throw new Error("scan_failed");
      setReport((await response.json()) as OptimizeReport);
    } catch {
      setMessage({ tone: "bad", text: "Could not read the media report — try again." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const optimize = async () => {
    if (busy) return;
    const target = report
      ? `${report.inlineCount} database image${report.inlineCount === 1 ? "" : "s"} (${formatBytes(
          report.inlineBytes
        )}) will be stored as hosted WebP files and oversized site images will be recompressed in place.`
      : "All saved images will be optimised.";
    if (!window.confirm(`${target}\n\nQuality is kept at ${quality}% so pictures stay sharp. Originals are backed up and can be restored.`)) {
      return;
    }
    setBusy("optimize");
    setMessage(null);
    try {
      const response = await fetch("/api/admin/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "optimize", quality }),
      });
      const body = (await response.json()) as {
        error?: string;
        savedBytes?: number;
        inline?: number;
        files?: number;
        scan?: OptimizeReport;
      };
      if (!response.ok) throw new Error(body.error ?? "optimize_failed");
      if (body.scan) setReport(body.scan);
      const saved = body.savedBytes ?? 0;
      setMessage(
        saved > 0
          ? {
              tone: "ok",
              text: `Saved ${formatBytes(saved)} — ${body.inline ?? 0} database image${
                body.inline === 1 ? "" : "s"
              } moved to hosted WebP and ${body.files ?? 0} site file${body.files === 1 ? "" : "s"} recompressed. Pages now load lighter.`,
            }
          : { tone: "warn", text: "Everything is already optimised — there was nothing left to shrink." }
      );
    } catch {
      setMessage({ tone: "bad", text: "Optimisation did not finish. Nothing was lost — try again." });
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    if (busy) return;
    if (!window.confirm("Restore the original images from the last optimisation? Images optimised since then are reverted too.")) {
      return;
    }
    setBusy("restore");
    setMessage(null);
    try {
      const response = await fetch("/api/admin/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore" }),
      });
      const body = (await response.json()) as { message?: string; ok?: boolean };
      setMessage({ tone: body.ok ? "ok" : "warn", text: body.message ?? "Restore finished." });
      await load();
    } catch {
      setMessage({ tone: "bad", text: "Restore failed — try again." });
    } finally {
      setBusy(null);
    }
  };

  const inlineDocs = report?.docs.filter((doc) => doc.items.length > 0) ?? [];

  return (
    <AdminCard
      title="Image & video optimizer"
      description="One click removes heavy inline images from the database, stores them as compact WebP files and recompresses oversized site images — every page gets lighter while pictures stay sharp."
      action={
        <div className="flex items-center gap-2">
          {report?.hasBackup && (
            <button
              type="button"
              onClick={() => void restore()}
              disabled={busy !== null || loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:border-red-200 hover:text-red-600 disabled:opacity-60"
            >
              <RotateCcw size={12} /> Restore originals
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            disabled={busy !== null || loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> {loading ? "Scanning…" : "Rescan"}
          </button>
        </div>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Inline images</p>
          <p className="mt-1 font-display text-[18px] font-extrabold text-ink-900">{loading ? "…" : report?.inlineCount ?? 0}</p>
          <p className="text-[10.5px] text-ink-400">
            {report && report.inlineBytes > 0 ? `${formatBytes(report.inlineBytes)} stored in the database` : "Database is clean"}
          </p>
        </div>
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Site images</p>
          <p className="mt-1 font-display text-[18px] font-extrabold text-ink-900">{loading ? "…" : report?.local.files ?? 0}</p>
          <p className="text-[10.5px] text-ink-400">
            {report ? `${formatBytes(report.local.bytes)} in /public · ${report.local.oversized.length} heavy` : "Not scanned yet"}
          </p>
        </div>
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Saved so far</p>
          <p className="mt-1 font-display text-[18px] font-extrabold text-emerald-600">
            {report?.lastRun ? formatBytes(report.lastRun.savedBytes) : "—"}
          </p>
          <p className="text-[10.5px] text-ink-400">
            {report?.lastRun ? `Last run ${new Date(report.lastRun.at).toLocaleDateString()}` : "No optimisation yet"}
          </p>
        </div>
        <div className="rounded-xl border border-ink-100 bg-white px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Delivery</p>
          <p className="mt-1 font-display text-[18px] font-extrabold text-ink-900">AVIF · WebP</p>
          <p className="text-[10.5px] text-ink-400">
            {report?.cloudinaryConfigured ? "Cloudinary + Next Image" : "Local hosting + Next Image"}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5">
        <label className="block">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">Quality</span>
          <select
            value={quality}
            onChange={(event) => setQuality(Number(event.target.value))}
            className="field mt-1 h-9 w-[170px] py-0 text-[12px]"
          >
            {[
              { value: 75, label: "Smaller · 75%" },
              { value: 82, label: "Balanced · 82%" },
              { value: 88, label: "Sharpest · 88%" },
            ].map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <p className="max-w-[320px] pb-1 text-[10.5px] leading-relaxed text-ink-500">
          82% is visually identical for product photos and banners. Lower it for maximum savings, raise it for extra-sharp
          artwork.
        </p>
        <div className="ml-auto pb-0.5">
          <button
            type="button"
            onClick={() => void optimize()}
            disabled={busy !== null || loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white transition hover:from-brand-800 hover:to-brand-700 disabled:opacity-60"
          >
            <Zap size={13} /> {busy === "optimize" ? "Optimising…" : busy === "restore" ? "Restoring…" : "One-click optimize"}
          </button>
        </div>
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

      {inlineDocs.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Heavy images stored in the database</p>
          {inlineDocs.map((doc) => (
            <div key={doc.id} className="rounded-xl border border-ink-100 px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-bold text-ink-900">{doc.label}</p>
                <span className="text-[11.5px] font-bold text-amber-600">{formatBytes(doc.bytes)}</span>
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {doc.items.slice(0, 4).map((item) => (
                  <span key={item.path} className="rounded-full bg-ink-100 px-2 py-0.5 text-[9.5px] font-semibold text-ink-500">
                    {item.path} · {formatBytes(item.bytes)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {(report?.local.oversized.length ?? 0) > 0 && (
        <div className="mt-3 space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Heaviest site images</p>
          {report!.local.oversized.map((file) => (
            <div key={file.relative} className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-1.5">
              <ImageIcon size={13} className="shrink-0 text-ink-400" />
              <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-ink-800">{file.relative}</span>
              <span className="text-[10.5px] text-ink-400">
                {file.width && file.height ? `${file.width} × ${file.height}` : "size unknown"}
              </span>
              <span className={cn("w-16 text-right text-[11.5px] font-bold", file.bytes > 300 * 1024 ? "text-amber-600" : "text-ink-700")}>
                {formatBytes(file.bytes)}
              </span>
            </div>
          ))}
        </div>
      )}

      <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500">
        <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-500" />
        Database images (popups, banners, logo uploads) are rebuilt as WebP files served from this site, so the storefront
        stops downloading megabytes of base64 on every visit. Videos keep their original link — Cloudinary videos already
        stream with automatic quality, and YouTube links stay light. Originals stay in a local backup for Restore.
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
