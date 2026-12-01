"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

const MAX_THUMBS = 12;

export function ProductGallery({ product }: { product: Product }) {
  const images = product.images.filter(Boolean).slice(0, MAX_THUMBS);
  if (images.length === 0) images.push("/file.svg");
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [preview, setPreview] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setCanHover(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const openPreview = useCallback((index = active) => {
    setActive(index);
    setPreview(true);
  }, [active]);

  const step = useCallback(
    (direction: 1 | -1) => {
      if (images.length < 2) return;
      setActive((current) => (current + direction + images.length) % images.length);
    },
    [images.length]
  );

  useEffect(() => {
    if (!preview) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreview(false);
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [preview, step]);

  useEffect(() => {
    const strip = thumbsRef.current;
    const thumb = strip?.children[active] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    if (window.matchMedia("(min-width: 1024px)").matches) {
      const top = thumb.offsetTop - strip.clientHeight / 2 + thumb.clientHeight / 2;
      strip.scrollTo({ top, behavior: "smooth" });
    } else {
      const left = thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2;
      strip.scrollTo({ left, behavior: "smooth" });
    }
  }, [active]);

  return (
    <div className="flex flex-col-reverse gap-5 lg:flex-row">
      <div
        ref={thumbsRef}
        className="flex shrink-0 gap-5 overflow-x-auto pb-1 [scrollbar-width:thin] lg:max-h-[450px] lg:w-[50px] lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0"
      >
        {images.map((image, index) => (
          <button
            key={`${image}-${index}`}
            type="button"
            onClick={() => setActive(index)}
            className={cn(
              "h-[50px] w-[50px] shrink-0 overflow-hidden rounded-[4px] border bg-white p-[2px] transition",
              index === active
                ? "border-[#ef4a23] shadow-[0_0_5px_rgba(239,74,35,0.2)]"
                : "border-[#ddd] hover:border-[#ef4a23]"
            )}
            aria-label={`View image ${index + 1}`}
          >
            <Image src={image} alt="" width={100} height={100} sizes="50px" className="h-full w-full object-contain" />
          </button>
        ))}
      </div>

      <div
        ref={frameRef}
        role="button"
        tabIndex={0}
        aria-label="Open image preview"
        onClick={() => openPreview()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openPreview();
          }
        }}
        onMouseEnter={() => canHover && setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onMouseMove={(event) => {
          if (!canHover) return;
          const rect = frameRef.current?.getBoundingClientRect();
          if (!rect) return;
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;
          setOrigin(`${x}% ${y}%`);
        }}
        className="relative min-w-0 flex-1 cursor-zoom-in overflow-hidden rounded-[6px] border border-[#f0f0f0] bg-white p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-[#ef4a23]"
      >
        <Image
          src={images[active]}
          alt={product.name}
          width={900}
          height={900}
          priority
          sizes="(max-width: 1024px) 100vw, 45vw"
          style={{ transformOrigin: origin }}
          className={cn(
            "mx-auto block h-[240px] w-auto max-w-full object-contain transition-transform duration-200 sm:h-[340px] lg:h-[420px]",
            hovering && canHover ? "scale-[2]" : "scale-100"
          )}
        />
      </div>

      {preview && (
        <Lightbox
          images={images}
          index={active}
          name={product.name}
          onClose={() => setPreview(false)}
          onIndex={setActive}
          onStep={step}
        />
      )}
    </div>
  );
}

function Lightbox({
  images,
  index,
  name,
  onClose,
  onIndex,
  onStep,
}: {
  images: string[];
  index: number;
  name: string;
  onClose: () => void;
  onIndex: (index: number) => void;
  onStep: (direction: 1 | -1) => void;
}) {
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-[#081621]/92 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${name} image preview`}
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <span className="text-[12px] font-semibold">
          {name} · {index + 1}/{images.length}
        </span>
        <div className="flex items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            onClick={() => setZoom((value) => !value)}
            aria-label={zoom ? "Zoom out" : "Zoom in"}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            {zoom ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      <div
        className="relative min-h-0 flex-1"
        onClick={(event) => event.stopPropagation()}
        onMouseMove={(event) => {
          if (!zoom) return;
          const rect = event.currentTarget.getBoundingClientRect();
          setOrigin(
            `${((event.clientX - rect.left) / rect.width) * 100}% ${((event.clientY - rect.top) / rect.height) * 100}%`
          );
        }}
      >
        <Image
          key={images[index]}
          src={images[index]}
          alt={`${name} — image ${index + 1}`}
          fill
          sizes="100vw"
          style={{ transformOrigin: origin, transform: zoom ? "scale(2)" : undefined }}
          onClick={() => setZoom((value) => !value)}
          className={cn("select-none object-contain p-4 transition-transform duration-300", zoom ? "cursor-zoom-out" : "cursor-zoom-in")}
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => {
                setZoom(false);
                onStep(-1);
              }}
              className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#081621] shadow-lg transition hover:bg-white"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => {
                setZoom(false);
                onStep(1);
              }}
              className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#081621] shadow-lg transition hover:bg-white"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      <div className="flex justify-center px-4 pb-4" onClick={(event) => event.stopPropagation()}>
        <div className="flex max-w-full gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((image, thumbIndex) => (
            <button
              key={`${image}-light-${thumbIndex}`}
              type="button"
              onClick={() => {
                setZoom(false);
                onIndex(thumbIndex);
              }}
              className={cn(
                "relative h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 bg-white/10 transition",
                thumbIndex === index ? "border-white" : "border-white/20 hover:border-white/60"
              )}
              aria-label={`Image ${thumbIndex + 1}`}
            >
              <Image src={image} alt="" fill sizes="56px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
