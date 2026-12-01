"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1a2a] px-4 py-2 text-[12.5px] font-bold text-white transition hover:bg-[#16304c]"
    >
      <Printer size={14} />
      Print / save as PDF
    </button>
  );
}
