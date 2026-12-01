"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCheck,
  ChevronLeft,
  Inbox,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Trash2,
  UserRound,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { IconButton } from "./ui";

type Role = "user" | "assistant" | "admin";

type ThreadSummary = {
  id: string;
  visitorId: string;
  name: string;
  page: string;
  status: "open" | "closed";
  unread: number;
  lastMessage: string;
  lastRole: Role;
  lastMessageAt: string;
  messageCount: number;
};

type ThreadMessage = { id: string; role: Role; content: string; at: string };

type ThreadDetail = ThreadSummary & { visitorUnread: number; messages: ThreadMessage[] };

type Filter = "all" | "unread" | "open" | "closed";

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 45_000) return "now";
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short" });
};

const fullTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const visitorLabel = (thread: ThreadSummary) =>
  thread.name || `Visitor ${thread.visitorId.slice(-4).toUpperCase()}`;

function ChatBubble({ message }: { message: ThreadMessage }) {
  const isVisitor = message.role === "user";
  const isAdmin = message.role === "admin";
  return (
    <div className={cn("flex", isVisitor ? "justify-start" : "justify-end")}>
      <div className={cn("max-w-[82%]", isVisitor ? "text-left" : "text-right")}>
        <div
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider",
            isVisitor ? "bg-ink-100 text-ink-500" : isAdmin ? "bg-orange-50 text-[#c2410c]" : "bg-sky-50 text-sky-600"
          )}
        >
          {isVisitor ? <UserRound size={10} /> : isAdmin ? <MessageSquare size={10} /> : <Bot size={10} />}
          {isVisitor ? "Visitor" : isAdmin ? "Support" : "AI assistant"}
        </div>
        <div
          className={cn(
            "mt-1 whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed shadow-sm",
            isVisitor
              ? "rounded-bl-md border border-ink-100 bg-white text-ink-700"
              : isAdmin
                ? "rounded-br-md bg-gradient-to-br from-[#ef4a23] to-[#ff7a45] text-white"
                : "rounded-br-md border border-sky-100 bg-sky-50/70 text-ink-700"
          )}
        >
          {message.content}
        </div>
        <p className="mt-0.5 px-1 text-[10px] text-ink-400">{fullTime(message.at)}</p>
      </div>
    </div>
  );
}

export function LiveChatManager() {
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [unread, setUnread] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ThreadDetail | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);
  const detailIdRef = useRef<string | null>(null);

  const loadList = useCallback(async () => {
    try {
      const body = await apiFetch<{ threads: ThreadSummary[]; unread: number }>(
        `/api/admin/live-chat?limit=100&t=${Date.now()}`,
        { cache: "no-store" }
      );
      setThreads(body.threads);
      setUnread(body.unread);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load conversations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void loadList(), 0);
    const timer = window.setInterval(() => void loadList(), 10_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [loadList]);

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") void loadList();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [loadList]);

  const loadDetail = useCallback(async (id: string, silent = false) => {
    if (!silent) setDetailLoading(true);
    try {
      const body = await apiFetch<{ thread: ThreadDetail }>(
        `/api/admin/live-chat?id=${encodeURIComponent(id)}&t=${Date.now()}`,
        { cache: "no-store" }
      );
      detailIdRef.current = id;
      setDetail(body.thread);
      setError("");
      setThreads((previous) =>
        previous.map((thread) => (thread.id === id ? { ...thread, unread: 0 } : thread))
      );
    } catch (cause) {
      if (!silent) setError(cause instanceof Error ? cause.message : "Could not load the conversation.");
    } finally {
      if (!silent) setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const initial = window.setTimeout(() => void loadDetail(selectedId), 0);
    const timer = window.setInterval(() => {
      if (!sending) void loadDetail(selectedId, true);
    }, 8_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [selectedId, loadDetail, sending]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [detail?.messages.length, selectedId]);

  const sendReply = async () => {
    const message = reply.trim();
    if (!message || !selectedId || sending) return;
    setSending(true);
    setError("");
    try {
      const body = await apiFetch<{ thread: ThreadDetail }>("/api/admin/live-chat", {
        method: "POST",
        body: JSON.stringify({ id: selectedId, message }),
      });
      setDetail(body.thread);
      setReply("");
      void loadList();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reply could not be sent.");
    } finally {
      setSending(false);
    }
  };

  const toggleStatus = async () => {
    if (!detail) return;
    try {
      const body = await apiFetch<{ thread: ThreadDetail }>("/api/admin/live-chat", {
        method: "PATCH",
        body: JSON.stringify({ id: detail.id, action: detail.status === "open" ? "close" : "reopen" }),
      });
      setDetail(body.thread);
      void loadList();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the status.");
    }
  };

  const removeThread = async () => {
    if (!detail) return;
    if (!window.confirm(`Delete the conversation with ${visitorLabel(detail)}? This cannot be undone.`)) return;
    try {
      await apiFetch<{ removed: boolean }>(`/api/admin/live-chat?id=${encodeURIComponent(detail.id)}`, {
        method: "DELETE",
      });
      setSelectedId(null);
      setDetail(null);
      setNotice("Conversation deleted.");
      void loadList();
      window.setTimeout(() => setNotice(""), 2400);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the conversation.");
    }
  };

  const filtered = threads.filter((thread) => {
    if (filter === "unread" && thread.unread === 0) return false;
    if (filter === "open" && thread.status !== "open") return false;
    if (filter === "closed" && thread.status !== "closed") return false;
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      const haystack = `${thread.visitorId} ${thread.name} ${thread.lastMessage} ${thread.page}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All", count: threads.length },
    { value: "unread", label: "Unread", count: threads.filter((thread) => thread.unread > 0).length },
    { value: "open", label: "Open", count: threads.filter((thread) => thread.status === "open").length },
    { value: "closed", label: "Closed", count: threads.filter((thread) => thread.status === "closed").length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-[17px] font-bold text-[#0b1a2a]">Live chat inbox</h1>
          <p className="mt-0.5 text-[12px] text-ink-500">
            Every visitor conversation is saved here. The AI assistant replies instantly — jump in any time.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {unread > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff1ec] px-3 py-1.5 text-[11.5px] font-bold text-[#c2410c] ring-1 ring-[#fda674]/40">
              <Inbox size={12} />
              {unread} unread
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadList()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6eaf0] bg-white px-3 py-2 text-[12px] font-semibold text-ink-700 transition hover:bg-ink-50"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>
      </div>

      {(error || notice) && (
        <p
          className={cn(
            "rounded-lg px-3.5 py-2.5 text-[12px] font-semibold",
            error ? "border border-red-100 bg-red-50 text-red-700" : "border border-emerald-100 bg-emerald-50 text-emerald-700"
          )}
        >
          {error || notice}
        </p>
      )}

      <div className="grid overflow-hidden rounded-[14px] border border-[#e6eaf0] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05),0_6px_20px_rgba(16,24,40,0.06)] lg:h-[calc(100dvh-15rem)] lg:min-h-[540px] lg:grid-cols-[330px_1fr]">
        <div className={cn("flex min-h-0 flex-col border-b border-[#e6eaf0] lg:border-b-0 lg:border-r", selectedId && "hidden lg:flex")}>
          <div className="space-y-2 border-b border-[#e6eaf0] p-3">
            <label className="relative block">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search visitor, message or page…"
                className="h-9 w-full rounded-lg border border-[#e6eaf0] bg-[#f8fafc] pl-9 pr-3 text-[12px] text-ink-800 outline-none transition placeholder:text-ink-400 focus:border-[#fda674] focus:bg-white focus:ring-2 focus:ring-[#ef4a23]/10"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {filters.map((entry) => (
                <button
                  key={entry.value}
                  type="button"
                  onClick={() => setFilter(entry.value)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
                    filter === entry.value
                      ? "bg-[#0b1a2a] text-white"
                      : "bg-ink-50 text-ink-500 hover:bg-ink-100"
                  )}
                >
                  {entry.label} <span className="opacity-60">{entry.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <p className="p-5 text-[12px] text-ink-400">Loading conversations…</p>
            ) : filtered.length === 0 ? (
              <div className="p-6 text-center">
                <MessageSquare size={22} className="mx-auto text-ink-300" />
                {error ? (
                  <>
                    <p className="mt-2 text-[12px] font-semibold text-red-600">Couldn&apos;t load conversations</p>
                    <button
                      type="button"
                      onClick={() => void loadList()}
                      className="mt-2 rounded-lg border border-[#e6eaf0] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-ink-700 transition hover:bg-ink-50"
                    >
                      Try again
                    </button>
                  </>
                ) : threads.length === 0 ? (
                  <>
                    <p className="mt-2 text-[12px] font-semibold text-ink-500">No conversations yet</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
                      Chats from the website widget will appear here. If you just chatted, hard-refresh that tab
                      (Ctrl+Shift+R) so the newest widget is running.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-[12px] font-semibold text-ink-500">No chats match this filter</p>
                    <p className="mt-1 text-[11px] text-ink-400">Try All or clear the search.</p>
                  </>
                )}
              </div>
            ) : (
              filtered.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setSelectedId(thread.id)}
                  className={cn(
                    "block w-full border-b border-[#f1f4f8] px-3.5 py-3 text-left transition hover:bg-[#f8fafc]",
                    selectedId === thread.id && "bg-[#fff7f3] hover:bg-[#fff7f3]"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#0b1a2a,#16304c)] text-[11px] font-bold text-white">
                      {visitorLabel(thread).replace(/^Visitor\s*/i, "").charAt(0).toUpperCase() || "V"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[12.5px] font-bold text-ink-900">{visitorLabel(thread)}</span>
                        {thread.status === "closed" && (
                          <span className="rounded bg-ink-100 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-ink-500">
                            Closed
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-ink-500">{thread.lastMessage || "New conversation"}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-[10px] font-semibold text-ink-400">{timeAgo(thread.lastMessageAt)}</span>
                      {thread.unread > 0 && (
                        <span className="grid h-4 min-w-4 place-items-center rounded-full bg-[#ef4a23] px-1 text-[9.5px] font-bold text-white">
                          {thread.unread > 9 ? "9+" : thread.unread}
                        </span>
                      )}
                    </span>
                  </div>
                  {thread.page && (
                    <p className="mt-1.5 truncate text-[10px] text-ink-400">{thread.page}</p>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        <div className={cn("flex min-h-0 flex-col", !selectedId && "hidden lg:flex")}>
          {!selectedId || !detail ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#fff1ec] text-[#ef4a23]">
                <MessageSquare size={24} />
              </span>
              <p className="mt-3 text-[13.5px] font-bold text-ink-800">Pick a conversation</p>
              <p className="mt-1 max-w-[260px] text-[12px] leading-relaxed text-ink-500">
                {detailLoading ? "Loading…" : "Select a chat on the left to read the full history and reply as support."}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 border-b border-[#e6eaf0] px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setDetail(null);
                  }}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 transition hover:bg-ink-100 lg:hidden"
                  aria-label="Back to conversations"
                >
                  <ChevronLeft size={17} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-ink-900">{visitorLabel(detail)}</p>
                  <p className="truncate text-[10.5px] text-ink-400">
                    {detail.messageCount} messages · last active {timeAgo(detail.lastMessageAt)}
                    {detail.page ? ` · ${detail.page}` : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "hidden items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide sm:inline-flex",
                    detail.status === "open" ? "bg-emerald-50 text-emerald-700" : "bg-ink-100 text-ink-500"
                  )}
                >
                  <span className={cn("h-1.5 w-1.5 rounded-full", detail.status === "open" ? "bg-emerald-500" : "bg-ink-400")} />
                  {detail.status}
                </span>
                <button
                  type="button"
                  onClick={() => void toggleStatus()}
                  className="rounded-lg border border-[#e6eaf0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink-600 transition hover:bg-ink-50"
                >
                  {detail.status === "open" ? "Close" : "Reopen"}
                </button>
                <IconButton label="Delete conversation" tone="danger" onClick={() => void removeThread()}>
                  <Trash2 size={14} />
                </IconButton>
              </div>

              <div ref={bodyRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#f8fafc] px-4 py-4">
                {detail.messages.map((message) => (
                  <ChatBubble key={message.id} message={message} />
                ))}
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendReply();
                }}
                className="border-t border-[#e6eaf0] bg-white p-3"
              >
                <div className="flex items-end gap-2">
                  <textarea
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        void sendReply();
                      }
                    }}
                    rows={2}
                    maxLength={2000}
                    placeholder={`Reply to ${visitorLabel(detail)}…  (Enter to send, Shift+Enter for a new line)`}
                    className="min-h-[46px] flex-1 resize-none rounded-lg border border-[#e6eaf0] bg-[#f8fafc] px-3 py-2.5 text-[12.5px] text-ink-800 outline-none transition placeholder:text-ink-400 focus:border-[#fda674] focus:bg-white focus:ring-2 focus:ring-[#ef4a23]/10"
                  />
                  <button
                    type="submit"
                    disabled={!reply.trim() || sending}
                    className="inline-flex h-[46px] items-center gap-2 rounded-lg bg-gradient-to-r from-[#ef4a23] to-[#ff7a45] px-4 text-[12.5px] font-bold text-white shadow-[0_10px_20px_-12px_rgba(239,74,35,0.9)] transition hover:from-[#d63d18] hover:to-[#ef4a23] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {sending ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
                    Send
                  </button>
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-ink-400">
                  <CheckCheck size={11} />
                  Sent as support — the visitor sees it in the widget within a few seconds.
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
