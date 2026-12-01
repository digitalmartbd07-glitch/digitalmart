"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, RefreshCw, Send, Sparkles, X } from "lucide-react";
import { useSiteSettings } from "@/components/site-settings-provider";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

type ChatEntry = { id: string; role: "user" | "assistant"; content: string; error?: boolean };

const quickPrompts = [
  "Delivery charges",
  "Track my order",
  "Gaming laptop under ৳90,000",
  "PC & CCTV builder",
  "Warranty & returns",
];

const newId = () => `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function MessageBody({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <span key={index} className="block h-1.5" />;
        if (trimmed.startsWith("/") && !trimmed.includes(" ")) {
          return (
            <Link
              key={index}
              href={trimmed}
              className="block font-semibold underline decoration-current/40 underline-offset-2"
            >
              {trimmed}
            </Link>
          );
        }
        if (trimmed.startsWith("http")) {
          return (
            <a
              key={index}
              href={trimmed}
              target="_blank"
              rel="noreferrer"
              className="block break-all font-semibold underline decoration-current/40 underline-offset-2"
            >
              {trimmed}
            </a>
          );
        }
        return (
          <span key={index} className="block">
            {line}
          </span>
        );
      })}
    </>
  );
}

export function ChatWidget() {
  const { settings } = useSiteSettings();
  const chat = settings.chat;
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const welcome: ChatEntry = {
    id: "welcome",
    role: "assistant",
    content: chat.welcome.trim() || `Hi! I'm the ${brand.name} assistant. Ask me about products, prices, delivery or order tracking.`,
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending, open]);

  const openPanel = () => {
    setOpen(true);
    setSeen(true);
    if (messages.length === 0) setMessages([welcome]);
  };

  const reset = () => {
    setMessages([welcome]);
    setInput("");
  };

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || sending) return;
    const entry: ChatEntry = { id: newId(), role: "user", content };
    const next = messages.length === 0 ? [welcome, entry] : [...messages, entry];
    setMessages(next);
    setInput("");
    setSending(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.filter((message) => message.id !== "welcome").map(({ role, content: body }) => ({
            role,
            content: body,
          })),
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) throw new Error(data.error || "No reply");
      setMessages((previous) => [...previous, { id: newId(), role: "assistant", content: data.reply! }]);
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          id: newId(),
          role: "assistant",
          error: true,
          content: `I couldn't reach the assistant just now. Please call ${brand.supportPhone} or send us a message from /contact.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  if (!chat.enabled) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Customer chat"
          className="animate-mega-in flex h-[min(560px,calc(100dvh-7rem))] w-[min(382px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-[0_30px_70px_-24px_rgba(4,14,21,0.55)]"
        >
          <div className="relative flex items-center gap-3 bg-[linear-gradient(120deg,#081621_0%,#153651_100%)] px-4 py-3.5 text-white">
            <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-[#ef4a23]/30 blur-2xl" />
            <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ef4a23] to-[#ff7a45] shadow-[0_0_18px_rgba(239,74,35,0.5)]">
              <Sparkles size={17} />
            </span>
            <div className="relative min-w-0 flex-1">
              <p className="truncate font-display text-[13.5px] font-extrabold leading-tight">{chat.title}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-white/60">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
                Online · replies instantly
              </p>
            </div>
            <button
              type="button"
              onClick={reset}
              aria-label="Start a new chat"
              title="Start a new chat"
              className="relative grid h-8 w-8 place-items-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <RefreshCw size={14} />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="relative grid h-8 w-8 place-items-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          <div ref={bodyRef} className="flex-1 space-y-3 overflow-y-auto bg-[#f4f6fa] px-3.5 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed shadow-sm",
                    message.role === "user"
                      ? "rounded-br-md bg-gradient-to-br from-[#ef4a23] to-[#ff7a45] text-white"
                      : message.error
                        ? "rounded-bl-md border border-red-100 bg-red-50 text-red-700"
                        : "rounded-bl-md border border-ink-100 bg-white text-ink-700"
                  )}
                >
                  <MessageBody text={message.content} />
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-ink-100 bg-white px-4 py-3 shadow-sm">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#ef4a23]/70"
                      style={{ animationDelay: `${dot * 120}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {messages.length <= 1 && !sending && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void send(prompt)}
                    className="rounded-full border border-[#fda674]/60 bg-white px-2.5 py-1.5 text-[10.5px] font-semibold text-[#bd330b] transition hover:-translate-y-0.5 hover:bg-[#fff4ed] hover:shadow-sm"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
            className="flex items-center gap-2 border-t border-ink-100 bg-white px-3 py-2.5"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about products, delivery, tracking…"
              aria-label="Message"
              maxLength={600}
              className="h-10 min-w-0 flex-1 rounded-lg border border-ink-200 bg-ink-50/50 px-3 text-[12.5px] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-[#fda674] focus:bg-white focus:ring-2 focus:ring-[#ef4a23]/15"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[#ef4a23] to-[#ff7a45] text-white transition hover:from-[#d63d18] hover:to-[#ef4a23] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {!open && (
        <button
          type="button"
          onClick={openPanel}
          aria-label="Open customer chat"
          className="group relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#ef4a23] to-[#ff7a45] text-white shadow-[0_16px_34px_-12px_rgba(239,74,35,0.85)] transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-12px_rgba(239,74,35,0.95)]"
        >
          <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#ef4a23]/40 [animation-duration:2.6s]" />
          <MessageCircle size={24} />
          {!seen && (
            <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] font-extrabold text-[#e4430f] shadow ring-2 ring-[#ef4a23]">
              1
            </span>
          )}
          <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg bg-[#081621] px-3 py-1.5 text-[11px] font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100 sm:block">
            Chat with us
          </span>
        </button>
      )}
    </div>
  );
}
