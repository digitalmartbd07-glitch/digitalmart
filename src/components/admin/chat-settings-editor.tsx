"use client";

import Link from "next/link";
import { Headset, Languages, MessageCircle, MessagesSquare } from "lucide-react";
import type { ChatSettings } from "@/lib/site-settings";
import { AdminCard, AdminInput, StageControls, Toggle } from "./ui";
import { useStagedSettings } from "./use-staged-settings";

const languages = [
  { label: "বাংলা", hint: "Bengali script — “ডেলিভারি চার্জ কত?”" },
  { label: "English", hint: "“What is the delivery charge?”" },
  { label: "Banglish", hint: "“Delivery charge koto?”" },
];

export function ChatSettingsEditor() {
  const { settings, update, editing, beginDraft } = useStagedSettings();
  const { chat } = settings;

  const setChat = (patch: Partial<ChatSettings>) => {
    update((previous) => ({ ...previous, chat: { ...previous.chat, ...patch } }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Customer engagement</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Live chat settings</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Control the chat bubble customers see on every page. Every conversation is saved and answered
            automatically in Bangla, English or Banglish — you can jump in from the inbox any time.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StageControls editing={editing} onBegin={beginDraft} />
          <Link
            href="/admin/live-chat"
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            <MessagesSquare size={14} />
            Open chat inbox
          </Link>
        </div>
      </div>

      <AdminCard
        title="Chat widget"
        description="Show or hide the floating assistant, and set the name and first message customers see."
        action={
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-ink-500">{chat.enabled ? "Online" : "Hidden"}</span>
            <Toggle
              checked={chat.enabled}
              onChange={(enabled) => setChat({ enabled })}
              label="Show the live chat on the storefront"
            />
          </div>
        }
      >
        <div className="grid gap-3 lg:grid-cols-[1fr_300px] lg:items-start">
          <div className="space-y-3">
            <AdminInput
              label="Assistant name"
              value={chat.title}
              onChange={(title) => setChat({ title })}
              placeholder="DigitalMart Assistant"
              hint="Shown in the chat header on the storefront."
            />
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Welcome message
              </span>
              <textarea
                value={chat.welcome}
                onChange={(event) => setChat({ welcome: event.target.value })}
                rows={4}
                className="field w-full py-2 text-[12.5px]"
                placeholder="Hi! Ask me in English, বাংলা or Banglish — products, prices, delivery or tracking."
              />
              <span className="mt-1 block text-[10.5px] text-ink-400">
                First message customers see when they open the chat. Tip: mention that they can write in বাংলা,
                English or Banglish.
              </span>
            </label>
          </div>
          <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-400">Storefront preview</p>
            <div className="mt-2 overflow-hidden rounded-xl border border-ink-100 bg-white">
              <div className="flex items-center gap-2 bg-[linear-gradient(120deg,#081621,#153651)] px-3 py-2.5 text-white">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#ef4a23] to-[#ff7a45]">
                  <MessageCircle size={14} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] font-bold">{chat.title || "DigitalMart Assistant"}</span>
                  <span className="flex items-center gap-1 text-[9px] text-white/60">
                    <span className="h-1 w-1 rounded-full bg-emerald-400" />
                    Online · বাংলা / English / Banglish
                  </span>
                </span>
              </div>
              <div className="bg-[#f4f6fa] p-2.5">
                <p className="whitespace-pre-line rounded-2xl rounded-bl-md border border-ink-100 bg-white px-2.5 py-2 text-[10px] leading-relaxed text-ink-600">
                  {chat.welcome || "Hi! Ask me in English, বাংলা or Banglish — products, prices, delivery or tracking."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title="Reply languages"
        description="The assistant detects the customer's language automatically and answers in the same style. No extra setup needed."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {languages.map((language) => (
            <div key={language.label} className="rounded-xl border border-ink-100 bg-white p-3">
              <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink-900">
                <Languages size={13} className="text-[#ef4a23]" />
                {language.label}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-500">{language.hint}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#fde3d6] bg-[#fff7f2] px-3.5 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-[#ef4a23] ring-1 ring-[#fda674]/40">
            <Headset size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold text-ink-800">AI first, you take over when needed</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">
              Conversations are stored with the visitor&apos;s name, page and full history. Reply as support from the
              inbox — the visitor sees it in the widget within a few seconds.
            </p>
          </div>
          <Link href="/admin/live-chat" className="btn btn-primary shrink-0 text-[11.5px]">
            Go to inbox
          </Link>
        </div>
      </AdminCard>
    </div>
  );
}
