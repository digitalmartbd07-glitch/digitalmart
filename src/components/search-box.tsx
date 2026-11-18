"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { brandName, formatBDT, searchProducts } from "@/lib/data";

export function SearchBox({ autoFocus = false, onNavigate }: { autoFocus?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = query.trim().length >= 2 ? searchProducts(query).slice(0, 6) : [];

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const submit = (value: string) => {
    const q = value.trim();
    if (!q) return;
    setLoading(true);
    setOpen(false);
    onNavigate?.();
    router.push(`/search?q=${encodeURIComponent(q)}`);
    setTimeout(() => setLoading(false), 600);
  };

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(query);
        }}
        className="flex h-12 w-full items-center gap-2 rounded-xl border border-white/70 bg-white pl-4 pr-1.5 shadow-[0_10px_24px_-16px_rgba(3,15,56,0.95)] transition focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-300/30"
        role="search"
      >
        <Search size={17} className="shrink-0 text-ink-400" />
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          placeholder="Search for laptops, monitors, components…"
          aria-label="Search products"
          className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-ink-900 outline-none placeholder:text-ink-400"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-400 hover:bg-ink-100"
          >
            <X size={14} />
          </button>
        )}
        <button
          type="submit"
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-4 text-[12.5px] font-semibold text-white transition hover:from-brand-800 hover:to-brand-700"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : null}
          Search
        </button>
      </form>

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-[56px] z-50 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-2xl">
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-[12.5px] text-ink-500">
              No products found for <span className="font-semibold text-ink-800">“{query}”</span>
            </div>
          ) : (
            <ul className="divide-y divide-ink-50">
              {results.map((product) => (
                <li key={product.slug}>
                  <Link
                    href={`/product/${product.slug}`}
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      onNavigate?.();
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 transition hover:bg-ink-50"
                  >
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-ink-100 bg-white">
                      <Image src={product.images[0]} alt="" fill sizes="44px" className="object-contain p-1" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-ink-800">{product.name}</span>
                      <span className="block text-[10.5px] uppercase tracking-wide text-ink-400">
                        {brandName(product.brand)} · {product.sku}
                      </span>
                    </span>
                    <span className="shrink-0 text-[12px] font-bold text-ink-900">{formatBDT(product.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => submit(query)}
            className="flex w-full items-center justify-center gap-1 border-t border-ink-100 bg-ink-50/60 px-4 py-2.5 text-[12px] font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            View all results for “{query}”
          </button>
        </div>
      )}
    </div>
  );
}
