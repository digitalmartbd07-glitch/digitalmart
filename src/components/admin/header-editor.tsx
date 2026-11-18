"use client";

import Link from "next/link";
import {
  Camera,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  GitCompareArrows,
  Heart,
  MoveDown,
  MoveUp,
  ShoppingCart,
  Trash2,
  User,
} from "lucide-react";
import type { HeaderActionSettings, SiteSettings } from "@/lib/site-settings";
import { AdminCard, AdminInput, IconButton, StageControls, Toggle } from "./ui";
import { duplicateItem, LinkListEditor, makeId, moveItem } from "./link-list-editor";
import { useStagedSettings } from "./use-staged-settings";
import { cn } from "@/lib/utils";

const actionCards = [
  {
    key: "account",
    title: "Account",
    description: "Sign-in and account shortcut",
    icon: User,
    accent: "from-indigo-500 to-violet-600",
  },
  {
    key: "wishlist",
    title: "Wishlist",
    description: "Saved products with live badge",
    icon: Heart,
    accent: "from-rose-500 to-pink-600",
  },
  {
    key: "compare",
    title: "Compare",
    description: "Compare up to four products",
    icon: GitCompareArrows,
    accent: "from-amber-400 to-orange-600",
  },
  {
    key: "cart",
    title: "My cart",
    description: "Cart drawer and live subtotal",
    icon: ShoppingCart,
    accent: "from-brand-500 to-indigo-700",
  },
  {
    key: "builder",
    title: "PC & CC camera builder",
    description: "Animated gradient shortcut",
    icon: Cpu,
    accent: "from-violet-600 via-fuchsia-600 to-amber-500",
  },
] as const;

export function HeaderEditor() {
  const { settings, update, editing, beginDraft } = useStagedSettings();
  const { marquee } = settings;
  const visibleMarquee = marquee.items.filter((item) => item.visible && item.text.trim());

  const setMarquee = (patch: Partial<SiteSettings["marquee"]>) => {
    update((previous) => ({ ...previous, marquee: { ...previous.marquee, ...patch } }));
  };

  const updateMarqueeItem = (id: string, patch: Partial<SiteSettings["marquee"]["items"][number]>) => {
    setMarquee({
      items: marquee.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const updateAction = (key: keyof HeaderActionSettings, patch: Record<string, unknown>) => {
    update((previous) => ({
      ...previous,
      actions: {
        ...previous.actions,
        [key]: { ...previous.actions[key], ...patch },
      } as HeaderActionSettings,
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Header controls</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">
            Top header & marquee
          </h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Add, edit, hide, delete and reorder every header element. Marquee, top links, header buttons and extra
            shortcuts update the storefront instantly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StageControls editing={editing} onBegin={beginDraft} />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            <Eye size={14} />
            Preview header
          </Link>
        </div>
      </div>

      <AdminCard
        title="Scrolling text marquee"
        description="The announcement strip above the main header. Turn it off, change the speed, or manage each message."
        action={
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-ink-500">{marquee.enabled ? "Enabled" : "Disabled"}</span>
            <Toggle
              checked={marquee.enabled}
              onChange={(enabled) => setMarquee({ enabled })}
              label="Enable scrolling marquee"
            />
          </div>
        }
      >
        <div className="overflow-hidden rounded-xl bg-ink-950 px-3 py-2.5">
          {marquee.enabled && visibleMarquee.length > 0 ? (
            <div
              className="flex w-max animate-marquee"
              style={{ animationDuration: `${Math.max(8, marquee.speed)}s` }}
            >
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className="flex shrink-0 items-center gap-6 pr-6"
                  aria-hidden={copy === 1}
                >
                  {visibleMarquee.map((item) => (
                    <span
                      key={`${copy}-${item.id}`}
                      className="inline-flex items-center gap-2 whitespace-nowrap text-[11px] font-medium text-white/85"
                    >
                      <span className="h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                      {item.text}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <p className="py-1 text-center text-[11px] text-white/45">
              {marquee.enabled
                ? "Add at least one visible message to preview the marquee."
                : "Marquee is turned off in the storefront."}
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5">
          <span className="text-[11px] font-semibold text-ink-600">Scroll speed</span>
          <input
            type="range"
            min={10}
            max={64}
            step={2}
            value={marquee.speed}
            onChange={(event) => setMarquee({ speed: Number(event.target.value) })}
            aria-label="Marquee scroll speed"
            className="h-1.5 min-w-[160px] flex-1 cursor-pointer appearance-none rounded-full bg-ink-200 accent-brand-600"
          />
          <span className="rounded-md bg-white px-2 py-1 text-[10.5px] font-bold text-ink-700 ring-1 ring-ink-100">
            {marquee.speed}s loop
          </span>
          <span className="text-[10.5px] text-ink-400">Lower is faster</span>
        </div>

        <div className="mt-4 space-y-2.5">
          {marquee.items.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-xl border border-ink-100 bg-ink-50/40 p-2.5 sm:flex-row sm:items-center"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-[10px] font-bold text-ink-400 ring-1 ring-ink-100">
                {index + 1}
              </span>
              <input
                value={item.text}
                onChange={(event) => updateMarqueeItem(item.id, { text: event.target.value })}
                placeholder="Write an announcement…"
                aria-label={`Marquee message ${index + 1}`}
                className="field h-9 min-w-0 flex-1 py-0 text-[12.5px]"
              />
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.visible}
                  aria-label={`${item.visible ? "Hide" : "Show"} message ${index + 1}`}
                  title={item.visible ? "Visible in marquee" : "Hidden from marquee"}
                  onClick={() => updateMarqueeItem(item.id, { visible: !item.visible })}
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-lg transition",
                    item.visible
                      ? "text-brand-600 hover:bg-brand-50"
                      : "text-ink-300 hover:bg-ink-100"
                  )}
                >
                  {item.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                </button>
                <IconButton
                  label="Move up"
                  disabled={index === 0}
                  onClick={() => setMarquee({ items: moveItem(marquee.items, index, -1) })}
                >
                  <MoveUp size={14} />
                </IconButton>
                <IconButton
                  label="Move down"
                  disabled={index === marquee.items.length - 1}
                  onClick={() => setMarquee({ items: moveItem(marquee.items, index, 1) })}
                >
                  <MoveDown size={14} />
                </IconButton>
                <IconButton
                  label="Duplicate message"
                  onClick={() => setMarquee({ items: duplicateItem(marquee.items, index, "mq") })}
                >
                  <Copy size={14} />
                </IconButton>
                <IconButton
                  label="Delete message"
                  tone="danger"
                  onClick={() => setMarquee({ items: marquee.items.filter((row) => row.id !== item.id) })}
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setMarquee({
                items: [...marquee.items, { id: makeId("mq"), text: "New announcement", visible: true }],
              })
            }
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-3 py-2.5 text-[12px] font-semibold text-ink-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
          >
            <span className="text-[15px] leading-none">+</span>
            Add marquee text
          </button>
        </div>
      </AdminCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard
          title="Top bar links"
          description="The small utility links on the right side of the announcement bar."
        >
          <LinkListEditor
            items={settings.topLinks}
            onChange={(topLinks) => update((previous) => ({ ...previous, topLinks }))}
            addLabel="Add top bar link"
            newItem={{ label: "New link", href: "/contact" }}
            labelPlaceholder="Track order"
            hrefPlaceholder="/account/orders"
          />
        </AdminCard>

        <AdminCard
          title="Extra header shortcuts"
          description="Custom icon buttons shown beside the account and cart actions."
        >
          <LinkListEditor
            items={settings.extras}
            onChange={(extras) => update((previous) => ({ ...previous, extras }))}
            addLabel="Add header shortcut"
            newItem={{ label: "Offers", href: "/products?deal=1" }}
            labelPlaceholder="Offers"
            hrefPlaceholder="/products?deal=1"
          />
        </AdminCard>
      </div>

      <AdminCard
        title="Main header buttons"
        description="Rename, reposition and hide the main actions. Badges and cart totals stay automatic."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {actionCards.map(({ key, title, description, icon: Icon, accent }) => {
            const value = settings.actions[key];
            return (
              <div key={key} className="rounded-xl border border-ink-100 p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white shadow-sm",
                        accent
                      )}
                    >
                      <Icon size={16} />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-bold text-ink-900">{title}</p>
                      <p className="text-[10.5px] text-ink-400">{description}</p>
                    </div>
                  </div>
                  <Toggle
                    checked={value.visible}
                    onChange={(visible) => updateAction(key, { visible })}
                    label={`Show ${title} button`}
                  />
                </div>

                <div className="mt-3 grid gap-2.5">
                  <AdminInput
                    label="Button label"
                    value={value.label}
                    onChange={(label) => updateAction(key, { label })}
                  />
                  {(key === "account" || key === "builder") && (
                    <AdminInput
                      label="Caption"
                      value={settings.actions[key].caption}
                      onChange={(caption) => updateAction(key, { caption })}
                    />
                  )}
                  {key === "builder" && (
                    <AdminInput
                      label="Button link"
                      value={settings.actions.builder.href}
                      onChange={(href) => updateAction("builder", { href })}
                      hint="Use /builder or point it to a custom landing page."
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {!settings.actions.builder.visible && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">
            The builder button is hidden. The /builder page still works if you link to it from the footer or a top bar
            link.
          </p>
        )}
      </AdminCard>

      <p className="flex items-center gap-2 text-[11px] text-ink-400">
        <Camera size={13} />
        Header changes save to this browser instantly. Reset from the sidebar at any time.
      </p>
    </div>
  );
}
