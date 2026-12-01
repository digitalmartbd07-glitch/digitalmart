"use client";

import { useEffect, useRef } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Image as ImageIcon,
  Italic,
  List,
  ListOrdered,
  Underline,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";

const fontFamilies = ["Inter", "Manrope", "Arial", "Georgia", "Courier New", "Times New Roman"];
const fontSizes = ["12px", "13px", "14px", "16px", "18px", "22px", "28px"];

const SPEC_TABLE_CLASS = "dm-spec-table";

const escapeCell = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join("<br>");

function cellText(cell: Element) {
  const clone = cell.cloneNode(true) as Element;
  clone.querySelectorAll("br").forEach((node) => node.replaceWith("\n"));
  clone.querySelectorAll("p, div").forEach((node) => node.append("\n"));
  return (clone.textContent ?? "").replace(/\u00a0/g, " ");
}

function buildSpecTable(rows: { html: string; header: boolean }[][]) {
  const body = rows
    .filter((cells) => cells.some((cell) => cell.html))
    .map((cells) =>
      `<tr>${cells
        .map((cell) => {
          const tag = cell.header ? "th" : "td";
          return `<${tag}>${cell.html || "&nbsp;"}</${tag}>`;
        })
        .join("")}</tr>`
    )
    .join("");
  return body ? `<table class="${SPEC_TABLE_CLASS}"><tbody>${body}</tbody></table><p><br></p>` : "";
}

function specTableFromHtml(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const tables = [...doc.querySelectorAll("table")];
  if (tables.length === 0) return "";
  const largest = tables.reduce((best, table) =>
    table.rows.length * Math.max(1, table.rows[0]?.cells.length ?? 1) >
    best.rows.length * Math.max(1, best.rows[0]?.cells.length ?? 1)
      ? table
      : best
  );
  return buildSpecTable(
    [...largest.rows].map((row) =>
      [...row.cells].map((cell) => ({
        html: escapeCell(cellText(cell)),
        header: cell.tagName.toLowerCase() === "th",
      }))
    )
  );
}

function specTableFromText(text: string) {
  const lines = text.replace(/\r/g, "").split("\n").filter((line) => line.trim() !== "");
  if (!lines.some((line) => line.includes("\t"))) return "";
  return buildSpecTable(
    lines.map((line, index) =>
      line.split("\t").map((cell) => ({
        html: escapeCell(cell.replace(/\u00a0/g, " ")),
        header: index === 0,
      }))
    )
  );
}

function ToolButton({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid h-7 w-7 place-items-center rounded-md text-ink-500 transition hover:bg-ink-100 hover:text-ink-900",
        active && "bg-brand-50 text-brand-700"
      )}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({
  label,
  value,
  onChange,
  tall = false,
}: {
  label: string;
  value: string;
  onChange: (html: string) => void;
  tall?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lastValue = useRef(value);

  useEffect(() => {
    if (ref.current && value !== lastValue.current) {
      ref.current.innerHTML = value;
      lastValue.current = value;
    }
  }, [value]);

  const exec = (command: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    if (ref.current) {
      lastValue.current = ref.current.innerHTML;
      onChange(ref.current.innerHTML);
    }
  };

  const insertImage = () => {
    const url = window.prompt("Image URL (https://… or /images/…)");
    if (url) exec("insertImage", url);
  };

  const insertVideo = () => {
    const url = window.prompt("YouTube or video URL");
    if (!url) return;
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
    const embed = match ? `https://www.youtube.com/embed/${match[1]}` : url;
    ref.current?.focus();
    document.execCommand("insertHTML", false, `<br><iframe src="${embed}" style="width:100%;max-width:560px;aspect-ratio:16/9;border:0;border-radius:12px" allowfullscreen></iframe><br>`);
    if (ref.current) {
      lastValue.current = ref.current.innerHTML;
      onChange(ref.current.innerHTML);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const html = event.clipboardData.getData("text/html");
    const text = event.clipboardData.getData("text/plain");
    let markup = "";
    if (html && /<table[\s>]/i.test(html)) markup = specTableFromHtml(html);
    else if (!html && text.includes("\t")) markup = specTableFromText(text);
    if (!markup) return;
    event.preventDefault();
    ref.current?.focus();
    document.execCommand("insertHTML", false, markup);
    if (ref.current) {
      lastValue.current = ref.current.innerHTML;
      onChange(ref.current.innerHTML);
    }
  };

  return (
    <div>
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <div className="overflow-hidden rounded-xl border border-ink-200 bg-white focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-300/20">
        <div className="flex flex-wrap items-center gap-0.5 border-b border-ink-100 bg-ink-50/60 px-2 py-1.5">
          <select
            aria-label="Font family"
            defaultValue="Inter"
            onChange={(event) => exec("fontName", event.target.value)}
            className="mr-1 h-7 rounded-md border border-ink-200 bg-white px-1 text-[11px] text-ink-700"
          >
            {fontFamilies.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
          <select
            aria-label="Font size"
            defaultValue="14px"
            onChange={(event) => exec("fontSize", event.target.value)}
            className="mr-1 h-7 rounded-md border border-ink-200 bg-white px-1 text-[11px] text-ink-700"
          >
            {fontSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <ToolButton label="Bold" onClick={() => exec("bold")}>
            <Bold size={13} />
          </ToolButton>
          <ToolButton label="Italic" onClick={() => exec("italic")}>
            <Italic size={13} />
          </ToolButton>
          <ToolButton label="Underline" onClick={() => exec("underline")}>
            <Underline size={13} />
          </ToolButton>
          <input
            type="color"
            aria-label="Text colour"
            defaultValue="#1b2440"
            onChange={(event) => exec("foreColor", event.target.value)}
            className="mx-1 h-7 w-7 cursor-pointer rounded-md border border-ink-200 bg-white p-0.5"
          />
          <ToolButton label="Align left" onClick={() => exec("justifyLeft")}>
            <AlignLeft size={13} />
          </ToolButton>
          <ToolButton label="Align centre" onClick={() => exec("justifyCenter")}>
            <AlignCenter size={13} />
          </ToolButton>
          <ToolButton label="Align right" onClick={() => exec("justifyRight")}>
            <AlignRight size={13} />
          </ToolButton>
          <ToolButton label="Bullet list" onClick={() => exec("insertUnorderedList")}>
            <List size={13} />
          </ToolButton>
          <ToolButton label="Numbered list" onClick={() => exec("insertOrderedList")}>
            <ListOrdered size={13} />
          </ToolButton>
          <ToolButton label="Insert image" onClick={insertImage}>
            <ImageIcon size={13} />
          </ToolButton>
          <ToolButton label="Insert video" onClick={insertVideo}>
            <Video size={13} />
          </ToolButton>
        </div>
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          onPaste={handlePaste}
          onInput={() => {
            if (ref.current) {
              lastValue.current = ref.current.innerHTML;
              onChange(ref.current.innerHTML);
            }
          }}
          className={cn("rich-content px-3 py-2 text-[13px] leading-relaxed text-ink-800 outline-none", tall ? "min-h-[220px]" : "min-h-[110px]")}
        />
      </div>
    </div>
  );
}
