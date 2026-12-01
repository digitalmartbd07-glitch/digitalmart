"use client";

import type { ReactNode } from "react";
import { Image as ImageIcon, PencilLine, Plus } from "lucide-react";
import { uploadImageFile } from "@/lib/image";
import { cn } from "@/lib/utils";

export function AdminCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "admin-card-hover overflow-hidden rounded-[14px] border border-[#e6eaf0] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05),0_6px_20px_rgba(16,24,40,0.06)]",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e6eaf0] bg-gradient-to-b from-white to-[#fbfcfe] px-5 py-[18px]">
        <div>
          <h2 className="text-[15.5px] font-bold text-[#0b1a2a]">{title}</h2>
          {description && <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-ink-500">{description}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition",
        checked ? "bg-[#ef4a23]" : "bg-ink-200"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
          checked ? "left-[22px]" : "left-0.5"
        )}
      />
    </button>
  );
}

export function IconButton({
  label,
  onClick,
  disabled,
  tone = "neutral",
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: "neutral" | "danger";
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-35",
        tone === "danger"
          ? "text-ink-400 hover:bg-red-50 hover:text-red-600"
          : "text-ink-500 hover:bg-ink-100 hover:text-ink-900"
      )}
    >
      {children}
    </button>
  );
}

export function AdminInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field h-9 py-0 text-[12.5px]"
      />
      {hint && <span className="mt-1 block text-[10.5px] text-ink-400">{hint}</span>}
    </label>
  );
}

export function AdminImageInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <div>
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <div className="flex items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <ImageIcon size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder ?? "/images/brand/logo.png or https://…"}
            className="field h-9 w-full min-w-0 py-0 pl-8 text-[12px]"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
          <Plus size={12} /> Upload
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void uploadImageFile(file).then(onChange);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {hint && <span className="mt-1 block text-[10.5px] text-ink-400">{hint}</span>}
    </div>
  );
}

export function StageControls({ editing, onBegin }: { editing: boolean; onBegin: () => void }) {
  if (editing) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
        <PencilLine size={13} />
        Editing — review and save below
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onBegin}
      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-br from-[#ef4a23] to-[#ff6a3d] px-3.5 py-2 text-[11.5px] font-bold text-white shadow-[0_6px_16px_rgba(239,74,35,0.28)] transition hover:-translate-y-px hover:shadow-[0_8px_20px_rgba(239,74,35,0.35)]"
    >
      <PencilLine size={13} />
      Edit
    </button>
  );
}

export function AddRowButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-3 py-2.5 text-[12px] font-semibold text-ink-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
    >
      <span className="text-[15px] leading-none">+</span>
      {label}
    </button>
  );
}
