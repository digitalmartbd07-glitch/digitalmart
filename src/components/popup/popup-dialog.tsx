"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { PopupItem } from "@/lib/site-settings";

function videoEmbed(url: string) {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export function PopupDialog({ item, onClose }: { item: PopupItem; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const embed = item.media === "video" && item.videoUrl ? videoEmbed(item.videoUrl) : null;
  const titleId = `popup-title-${item.id}`;
  const hasBody = Boolean(item.title || item.text || (item.link && item.linkLabel));

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center overflow-y-auto bg-[#081621]/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={item.title ? titleId : undefined}
        aria-label={item.title ? undefined : "Announcement"}
        onClick={(event) => event.stopPropagation()}
        className="relative my-auto w-full max-w-[640px] overflow-hidden rounded-xl bg-white shadow-[0_24px_70px_rgba(8,22,33,0.45)]"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white transition hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <X size={17} />
        </button>

        {item.media === "image" && item.image && (
          // eslint-disable-next-line @next/next/no-img-element -- admin-supplied popup image (upload or URL)
          <img
            src={item.image}
            alt={item.title || "Announcement"}
            className="block max-h-[60vh] w-full bg-[#f4f6f9] object-contain"
          />
        )}

        {item.media === "video" && item.videoUrl && (
          embed ? (
            <div className="aspect-video w-full bg-black">
              <iframe
                src={embed}
                title={item.title || "Announcement video"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <video src={item.videoUrl} controls playsInline preload="metadata" className="block max-h-[60vh] w-full bg-black" />
          )
        )}

        {hasBody && (
          <div className="p-5 sm:p-6">
            {item.title && (
              <h2 id={titleId} className="text-[18px] font-bold leading-snug text-[#081621]">
                {item.title}
              </h2>
            )}
            {item.text && (
              <p className="mt-2 whitespace-pre-line text-[13.5px] leading-[1.7] text-[#555]">{item.text}</p>
            )}
            {item.link && item.linkLabel && (
              /^https?:\/\//.test(item.link) ? (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-[4px] bg-[#ef4a23] px-5 text-[13px] font-semibold text-white transition hover:bg-[#d63f1b]"
                >
                  {item.linkLabel}
                </a>
              ) : (
                <Link
                  href={item.link}
                  onClick={onClose}
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-[4px] bg-[#ef4a23] px-5 text-[13px] font-semibold text-white transition hover:bg-[#d63f1b]"
                >
                  {item.linkLabel}
                </Link>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
