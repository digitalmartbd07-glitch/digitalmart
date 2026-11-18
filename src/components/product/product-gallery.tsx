"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Expand, ShieldCheck, ZoomIn } from "lucide-react";
import { discountPercent } from "@/lib/data";
import type { Product } from "@/lib/types";

export function ProductGallery({ product }: { product: Product }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const frameRef = useRef<HTMLDivElement>(null);
  const discount = discountPercent(product);

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-3">
      <div
        ref={frameRef}
        onMouseEnter={() => setZoomed(true)}
        onMouseLeave={() => setZoomed(false)}
        onMouseMove={(event) => {
          const rect = frameRef.current?.getBoundingClientRect();
          if (!rect) return;
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;
          setOrigin(`${x}% ${y}%`);
        }}
        className="relative aspect-square overflow-hidden rounded-xl bg-gradient-to-b from-white to-ink-50/60"
      >
        <Image
          src={product.images[active]}
          alt={product.name}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 45vw"
          style={{ transformOrigin: origin }}
          className={`object-contain p-6 transition-transform duration-300 ${zoomed ? "scale-[1.9]" : "scale-100"}`}
        />

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {discount > 0 && (
            <span className="rounded-md bg-deal-500 px-2 py-1 text-[10.5px] font-bold text-white shadow">
              {discount}% OFF
            </span>
          )}
          {product.badge === "new" && (
            <span className="rounded-md bg-brand-600 px-2 py-1 text-[10.5px] font-bold uppercase text-white">New</span>
          )}
          {product.badge === "hot" && (
            <span className="rounded-md bg-amber-500 px-2 py-1 text-[10.5px] font-bold uppercase text-white">Hot</span>
          )}
        </div>

        <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-ink-500 shadow-sm ring-1 ring-ink-100">
          <ZoomIn size={12} /> Hover to zoom
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        {product.images.map((image, index) => (
          <button
            key={image}
            onClick={() => setActive(index)}
            className={`relative h-16 w-16 overflow-hidden rounded-lg border-2 bg-white transition ${
              index === active ? "border-brand-600" : "border-ink-100 hover:border-brand-300"
            }`}
            aria-label={`View image ${index + 1}`}
          >
            <Image src={image} alt="" fill sizes="64px" className="object-contain p-1" />
          </button>
        ))}
        <div className="ml-auto flex items-center gap-3 text-[10px] text-ink-400">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={12} className="text-emerald-500" /> Genuine product
          </span>
          <span className="inline-flex items-center gap-1">
            <Expand size={12} /> Official warranty
          </span>
        </div>
      </div>
    </div>
  );
}
