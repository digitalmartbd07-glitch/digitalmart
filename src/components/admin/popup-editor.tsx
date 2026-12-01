"use client";

import { useState } from "react";
import { Eye, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { newPopupItem, type PopupItem } from "@/lib/site-settings";
import { AdminCard, AdminImageInput, AdminInput, Toggle } from "./ui";
import { useStagedSettings } from "./use-staged-settings";
import { PopupDialog } from "@/components/popup/popup-dialog";

export function PopupEditor() {
  const { settings, update } = useStagedSettings();
  const items = settings.popups.items;
  const [preview, setPreview] = useState<PopupItem | null>(null);

  const setItems = (next: PopupItem[]) => {
    update((previous) => ({ ...previous, popups: { ...previous.popups, items: next } }));
  };

  const patch = (id: string, changes: Partial<PopupItem>) => {
    setItems(items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  };

  const remove = (item: PopupItem) => {
    if (!window.confirm(`Delete "${item.title || "this popup"}"?`)) return;
    setItems(items.filter((entry) => entry.id !== item.id));
  };

  return (
    <AdminCard
      title="Website popup"
      description="Show a popup on the storefront with an image or video, a title, a paragraph and an optional button. Visitors can close it; turn it off or delete it any time."
      action={
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-ink-500">
            {items.length} popup{items.length === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={() => setItems([...items, newPopupItem()])}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-700"
          >
            <Plus size={12} /> Add popup
          </button>
        </div>
      }
    >
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 p-5 text-center">
          <ImageIcon size={18} className="mx-auto text-ink-400" />
          <p className="mt-1.5 text-[12px] font-semibold text-ink-700">No popup yet</p>
          <p className="mt-0.5 text-[10.5px] text-ink-400">Add a popup to announce an offer, a campaign or site news.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={item.id} className="rounded-xl border border-ink-100 bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Toggle
                    checked={item.enabled}
                    onChange={(enabled) => patch(item.id, { enabled })}
                    label={`Show popup ${index + 1}`}
                  />
                  <span className="truncate text-[12px] font-semibold text-ink-800">
                    {item.title || `Popup ${index + 1}`}
                  </span>
                  <span
                    className={
                      item.enabled
                        ? "rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-100"
                        : "rounded-full bg-ink-100 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-ink-500"
                    }
                  >
                    {item.enabled ? "Shown" : "Hidden"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreview(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700"
                  >
                    <Eye size={12} /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-ink-500 transition hover:border-red-200 hover:text-red-600"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <AdminInput
                  label="Title"
                  value={item.title}
                  onChange={(title) => patch(item.id, { title })}
                  placeholder="This website is under construction"
                  hint="Shown under the media. Leave empty for image-only popups."
                />
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Media</span>
                  <select
                    value={item.media}
                    onChange={(event) => patch(item.id, { media: event.target.value as PopupItem["media"] })}
                    className="field h-9 w-full py-0"
                  >
                    <option value="none">Text only</option>
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                  <span className="mt-1 block text-[10px] text-ink-400">Image, video or no media at all.</span>
                </label>
              </div>

              {item.media === "image" && (
                <div className="mt-3">
                  <AdminImageInput
                    label="Popup image"
                    value={item.image}
                    onChange={(image) => patch(item.id, { image })}
                    hint="Any size works — large uploads are resized automatically."
                  />
                </div>
              )}

              {item.media === "video" && (
                <div className="mt-3">
                  <AdminInput
                    label="Video URL"
                    value={item.videoUrl}
                    onChange={(videoUrl) => patch(item.id, { videoUrl })}
                    placeholder="https://youtu.be/… or https://…/clip.mp4"
                    hint="YouTube link or a direct MP4 file link."
                  />
                </div>
              )}

              <label className="mt-3 block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Paragraph
                </span>
                <textarea
                  value={item.text}
                  onChange={(event) => patch(item.id, { text: event.target.value })}
                  rows={3}
                  placeholder="Thank you for your patience. Coming soon…"
                  className="field w-full py-2 text-[12.5px]"
                />
              </label>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <AdminInput
                  label="Button label (optional)"
                  value={item.linkLabel}
                  onChange={(linkLabel) => patch(item.id, { linkLabel })}
                  placeholder="Shop offers"
                />
                <AdminInput
                  label="Button link (optional)"
                  value={item.link}
                  onChange={(link) => patch(item.id, { link })}
                  placeholder="/offers or https://…"
                />
              </div>

              <label className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-ink-100 bg-ink-50/50 px-3 py-2">
                <span className="min-w-0">
                  <span className="block text-[11.5px] font-semibold text-ink-800">Show once per visit</span>
                  <span className="mt-0.5 block text-[10px] text-ink-400">
                    After a visitor closes it, the popup stays hidden for that browser session.
                  </span>
                </span>
                <Toggle
                  checked={item.oncePerSession}
                  onChange={(oncePerSession) => patch(item.id, { oncePerSession })}
                  label="Show this popup once per session"
                />
              </label>
            </div>
          ))}
          {items.filter((item) => item.enabled).length > 1 && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-800">
              More than one popup is enabled — the first one in this list is shown on the storefront.
            </p>
          )}
        </div>
      )}

      {preview && <PopupDialog item={preview} onClose={() => setPreview(null)} />}
    </AdminCard>
  );
}
