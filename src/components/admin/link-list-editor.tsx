"use client";

import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Trash2 } from "lucide-react";
import { AddRowButton, IconButton } from "./ui";
import type { VisibilityItem } from "@/lib/site-settings";

export const makeId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

export function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const next = [...list];
  const target = index + direction;
  if (target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function duplicateItem<T extends { id: string }>(list: T[], index: number, prefix: string): T[] {
  const copy = { ...list[index], id: makeId(prefix) };
  const next = [...list];
  next.splice(index + 1, 0, copy);
  return next;
}

export function LinkListEditor({
  items,
  onChange,
  addLabel,
  newItem,
  labelPlaceholder = "Label",
  hrefPlaceholder = "/category/laptops",
}: {
  items: VisibilityItem[];
  onChange: (items: VisibilityItem[]) => void;
  addLabel: string;
  newItem: { label: string; href: string };
  labelPlaceholder?: string;
  hrefPlaceholder?: string;
}) {
  const update = (id: string, patch: Partial<VisibilityItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  return (
    <div className="space-y-2.5">
      {items.length === 0 && (
        <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
          Nothing here yet. Add your first item below.
        </p>
      )}

      {items.map((item, index) => (
        <div
          key={item.id}
          className="rounded-xl border border-ink-100 bg-ink-50/40 p-2.5 transition hover:border-ink-200"
        >
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-[10px] font-bold text-ink-400 ring-1 ring-ink-100">
              {index + 1}
            </span>
            <div className="grid min-w-0 flex-1 gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <input
                value={item.label}
                onChange={(event) => update(item.id, { label: event.target.value })}
                placeholder={labelPlaceholder}
                aria-label={`${item.label || "Item"} label`}
                className="field h-9 min-w-0 py-0 text-[12.5px] font-semibold"
              />
              <input
                value={item.href}
                onChange={(event) => update(item.id, { href: event.target.value })}
                placeholder={hrefPlaceholder}
                aria-label={`${item.label || "Item"} link`}
                className="field h-9 min-w-0 py-0 text-[12.5px]"
              />
            </div>
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                role="switch"
                aria-checked={item.visible}
                aria-label={`${item.visible ? "Hide" : "Show"} ${item.label || "item"}`}
                title={item.visible ? "Visible in header" : "Hidden from header"}
                onClick={() => update(item.id, { visible: !item.visible })}
                className={
                  item.visible
                    ? "grid h-8 w-8 place-items-center rounded-lg text-brand-600 transition hover:bg-brand-50"
                    : "grid h-8 w-8 place-items-center rounded-lg text-ink-300 transition hover:bg-ink-100"
                }
              >
                {item.visible ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
              <IconButton
                label="Move up"
                onClick={() => onChange(moveItem(items, index, -1))}
                disabled={index === 0}
              >
                <ArrowUp size={14} />
              </IconButton>
              <IconButton
                label="Move down"
                onClick={() => onChange(moveItem(items, index, 1))}
                disabled={index === items.length - 1}
              >
                <ArrowDown size={14} />
              </IconButton>
              <IconButton
                label={`Duplicate ${item.label || "item"}`}
                onClick={() => onChange(duplicateItem(items, index, "link"))}
              >
                <Copy size={14} />
              </IconButton>
              <IconButton
                label={`Delete ${item.label || "item"}`}
                tone="danger"
                onClick={() => onChange(items.filter((row) => row.id !== item.id))}
              >
                <Trash2 size={14} />
              </IconButton>
            </div>
          </div>
        </div>
      ))}

      <AddRowButton
        label={addLabel}
        onClick={() => onChange([...items, { id: makeId("link"), ...newItem, visible: true }])}
      />
    </div>
  );
}
