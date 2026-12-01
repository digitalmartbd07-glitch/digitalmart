"use client";

import { CalendarDays } from "lucide-react";
import type { ReportGranularity } from "@/lib/reports";
import { cn } from "@/lib/utils";

export type DateRangeValue = { from: string; to: string; granularity: ReportGranularity };
export type RangePreset = "today" | "7d" | "30d" | "month";

const PRESETS: { key: RangePreset; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "month", label: "This month" },
];

export function ymd(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function rangeForPreset(preset: RangePreset, granularity: ReportGranularity = "day"): DateRangeValue {
  const now = new Date();
  if (preset === "today") return { from: ymd(now), to: ymd(now), granularity };
  if (preset === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: ymd(start), to: ymd(now), granularity };
  }
  const days = preset === "7d" ? 6 : 29;
  const start = new Date(now);
  start.setDate(start.getDate() - days);
  return { from: ymd(start), to: ymd(now), granularity };
}

export const DEFAULT_RANGE_30 = rangeForPreset("30d");
export const DEFAULT_RANGE_7 = rangeForPreset("7d");

export function rangeQuery(value: DateRangeValue) {
  return `from=${value.from}&to=${value.to}&granularity=${value.granularity}`;
}

export function DateRangeControls({
  value,
  onChange,
  showGranularity = true,
}: {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  showGranularity?: boolean;
}) {
  const activePreset = PRESETS.find((preset) => {
    const range = rangeForPreset(preset.key);
    return range.from === value.from && range.to === value.to;
  })?.key;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-100 bg-white px-3 py-2">
      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-400">
        <CalendarDays size={13} /> Period
      </span>
      <div className="flex flex-wrap items-center gap-1">
        {PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => onChange(rangeForPreset(preset.key, value.granularity))}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition",
              activePreset === preset.key
                ? "bg-brand-700 text-white"
                : "bg-ink-50 text-ink-600 hover:bg-ink-100"
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="date"
          value={value.from}
          max={value.to}
          onChange={(event) => event.target.value && onChange({ ...value, from: event.target.value })}
          className="field h-8 w-[136px] py-0 text-[11.5px]"
          aria-label="From date"
        />
        <span className="text-[11px] text-ink-400">to</span>
        <input
          type="date"
          value={value.to}
          min={value.from}
          onChange={(event) => event.target.value && onChange({ ...value, to: event.target.value })}
          className="field h-8 w-[136px] py-0 text-[11.5px]"
          aria-label="To date"
        />
      </div>
      {showGranularity && (
        <div className="ml-auto flex items-center gap-1 rounded-lg bg-ink-50 p-0.5">
          {(["day", "week", "month"] as ReportGranularity[]).map((unit) => (
            <button
              key={unit}
              type="button"
              onClick={() => onChange({ ...value, granularity: unit })}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize transition",
                value.granularity === unit ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-700"
              )}
            >
              {unit === "day" ? "Daily" : unit === "week" ? "Weekly" : "Monthly"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
