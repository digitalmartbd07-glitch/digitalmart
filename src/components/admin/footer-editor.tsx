"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, ImageIcon, Link2, Loader2, Trash2, Upload } from "lucide-react";
import type {
  FooterColumn,
  FooterSettings,
  MembershipItem,
  SocialIcon,
  SocialLink,
} from "@/lib/site-settings";
import { AdminCard, AdminInput, AddRowButton, IconButton, StageControls } from "./ui";
import { duplicateItem, LinkListEditor, makeId, moveItem } from "./link-list-editor";
import { useStagedSettings } from "./use-staged-settings";
import { uploadImageFile } from "@/lib/image";
import { cn } from "@/lib/utils";

const socialOptions: { value: SocialIcon; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "youtube", label: "YouTube" },
  { value: "instagram", label: "Instagram" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X (Twitter)" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "tiktok", label: "TikTok" },
];

export function FooterEditor() {
  const { settings, update, editing, beginDraft } = useStagedSettings();
  const footer = settings.footer;

  const setFooter = (patch: Partial<FooterSettings>) => {
    update((previous) => ({ ...previous, footer: { ...previous.footer, ...patch } }));
  };

  const updateColumn = (id: string, patch: Partial<FooterColumn>) => {
    setFooter({
      columns: footer.columns.map((column) => (column.id === id ? { ...column, ...patch } : column)),
    });
  };

  const updateMembership = (id: string, patch: Partial<MembershipItem>) => {
    setFooter({
      membership: footer.membership.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const [logoBusy, setLogoBusy] = useState("");

  const uploadLogo = async (id: string, file: File | undefined) => {
    if (!file) return;
    setLogoBusy(id);
    try {
      const url = await uploadImageFile(file, 600);
      updateMembership(id, { image: url });
    } finally {
      setLogoBusy("");
    }
  };

  const updateSocial = (id: string, patch: Partial<SocialLink>) => {
    setFooter({
      socials: footer.socials.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Footer controls</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">
            Footer links, membership & social
          </h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Add, edit, hide, delete and reorder every footer column, link, membership logo and social icon. The map
            link is editable too.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StageControls editing={editing} onBegin={beginDraft} />
          <Link
            href="/#site-footer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            <Eye size={14} />
            Preview footer
          </Link>
        </div>
      </div>

      <AdminCard
        title="Footer introduction & map"
        description="The sentence beside the logo, and the Google Maps button under the store address."
      >
        <label className="block">
          <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
            About text
          </span>
          <textarea
            value={footer.about}
            onChange={(event) => setFooter({ about: event.target.value })}
            rows={3}
            className="field w-full text-[12.5px] leading-relaxed"
          />
        </label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <AdminInput
            label="Map button label"
            value={footer.mapLabel}
            onChange={(mapLabel) => setFooter({ mapLabel })}
          />
          <AdminInput
            label="Map link"
            value={footer.mapHref}
            onChange={(mapHref) => setFooter({ mapHref })}
            hint="Paste the Google Maps share link."
          />
        </div>
      </AdminCard>

      <AdminCard
        title="Footer columns"
        description="Three columns by default: About Company, Customer Help and Customer Service. Rename, reorder, add or delete columns."
      >
        <div className="space-y-4">
          {footer.columns.map((column, index) => (
            <div key={column.id} className="rounded-xl border border-ink-100 bg-ink-50/40 p-3">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-[10px] font-bold text-ink-400 ring-1 ring-ink-100">
                  {index + 1}
                </span>
                <input
                  value={column.title}
                  onChange={(event) => updateColumn(column.id, { title: event.target.value })}
                  placeholder="Column title"
                  aria-label={`Footer column ${index + 1} title`}
                  className="field h-9 min-w-0 flex-1 py-0 text-[12.5px] font-bold"
                />
                <span className="hidden shrink-0 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-ink-400 ring-1 ring-ink-100 sm:inline">
                  {column.links.length} links
                </span>
                <div className="flex shrink-0 items-center">
                  <IconButton
                    label="Move column up"
                    disabled={index === 0}
                    onClick={() => setFooter({ columns: moveItem(footer.columns, index, -1) })}
                  >
                    <ArrowUp size={14} />
                  </IconButton>
                  <IconButton
                    label="Move column down"
                    disabled={index === footer.columns.length - 1}
                    onClick={() => setFooter({ columns: moveItem(footer.columns, index, 1) })}
                  >
                    <ArrowDown size={14} />
                  </IconButton>
                  <IconButton
                    label={`Duplicate ${column.title || "column"}`}
                    onClick={() => {
                      const copy: FooterColumn = {
                        ...column,
                        id: makeId("footer-col"),
                        title: `${column.title} copy`,
                        links: column.links.map((link) => ({ ...link, id: makeId("link") })),
                      };
                      const columns = [...footer.columns];
                      columns.splice(index + 1, 0, copy);
                      setFooter({ columns });
                    }}
                  >
                    <Copy size={14} />
                  </IconButton>
                  <IconButton
                    label={`Delete ${column.title || "column"}`}
                    tone="danger"
                    onClick={() =>
                      setFooter({ columns: footer.columns.filter((row) => row.id !== column.id) })
                    }
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </div>

              <div className="mt-2.5">
                <LinkListEditor
                  items={column.links}
                  onChange={(links) => updateColumn(column.id, { links })}
                  addLabel={`Add link to ${column.title || "column"}`}
                  newItem={{ label: "New link", href: "/contact" }}
                  labelPlaceholder="Link label"
                  hrefPlaceholder="/about"
                />
              </div>
            </div>
          ))}

          {footer.columns.length === 0 && (
            <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
              No columns yet. Add your first footer column below.
            </p>
          )}

          <AddRowButton
            label="Add footer column"
            onClick={() =>
              setFooter({
                columns: [...footer.columns, { id: makeId("footer-col"), title: "New column", links: [] }],
              })
            }
          />
        </div>
      </AdminCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard
          title="Membership logos"
          description="BCS, ECS, C-Cab, Swicta and any other partner. Upload a logo (PNG/JPG) or paste an image URL; leave it empty to show the name as a badge."
        >
          <div className="space-y-2.5">
            {footer.membership.map((item, index) => (
              <div key={item.id} className="rounded-xl border border-ink-100 bg-ink-50/40 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-[10px] font-bold text-ink-400 ring-1 ring-ink-100">
                    {index + 1}
                  </span>
                  <input
                    value={item.label}
                    onChange={(event) => updateMembership(item.id, { label: event.target.value })}
                    placeholder="BCS"
                    aria-label={`Membership ${index + 1} label`}
                    className="field h-9 min-w-0 flex-1 py-0 text-[12.5px] font-semibold"
                  />
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.visible}
                    aria-label={`${item.visible ? "Hide" : "Show"} ${item.label || "logo"}`}
                    onClick={() => updateMembership(item.id, { visible: !item.visible })}
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition",
                      item.visible ? "text-brand-600 hover:bg-brand-50" : "text-ink-300 hover:bg-ink-100"
                    )}
                  >
                    {item.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <IconButton
                    label="Move up"
                    disabled={index === 0}
                    onClick={() => setFooter({ membership: moveItem(footer.membership, index, -1) })}
                  >
                    <ArrowUp size={14} />
                  </IconButton>
                  <IconButton
                    label="Move down"
                    disabled={index === footer.membership.length - 1}
                    onClick={() => setFooter({ membership: moveItem(footer.membership, index, 1) })}
                  >
                    <ArrowDown size={14} />
                  </IconButton>
                  <IconButton
                    label={`Duplicate ${item.label || "logo"}`}
                    onClick={() => {
                      const membership = duplicateItem(footer.membership, index, "mem");
                      membership[index + 1] = { ...membership[index + 1], label: `${item.label} copy` };
                      setFooter({ membership });
                    }}
                  >
                    <Copy size={14} />
                  </IconButton>
                  <IconButton
                    label={`Delete ${item.label || "logo"}`}
                    tone="danger"
                    onClick={() =>
                      setFooter({ membership: footer.membership.filter((row) => row.id !== item.id) })
                    }
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
                <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                  <div className="flex items-center gap-1.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-ink-100 bg-white">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- admin-supplied logo preview
                        <img src={item.image} alt={item.label || "Membership logo"} className="h-full w-full object-contain p-1" />
                      ) : (
                        <ImageIcon size={13} className="text-ink-300" />
                      )}
                    </span>
                    <label className="relative block min-w-0 flex-1">
                      <ImageIcon
                        size={13}
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400"
                      />
                      <input
                        value={item.image}
                        onChange={(event) => updateMembership(item.id, { image: event.target.value })}
                        placeholder="/images/membership/bcs.png"
                        aria-label={`${item.label || "Membership"} image URL`}
                        className="field h-9 w-full min-w-0 py-0 pl-8 text-[12px]"
                      />
                    </label>
                    <label
                      className={cn(
                        "flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition",
                        logoBusy === item.id
                          ? "cursor-wait border-brand-200 bg-brand-50 text-brand-700"
                          : "border-ink-200 bg-white text-ink-600 hover:border-brand-300 hover:text-brand-700"
                      )}
                    >
                      {logoBusy === item.id ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                      {logoBusy === item.id ? "Uploading" : "Upload"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={logoBusy === item.id}
                        onChange={(event) => {
                          void uploadLogo(item.id, event.target.files?.[0]);
                          event.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <label className="relative block">
                    <Link2
                      size={13}
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400"
                    />
                    <input
                      value={item.href}
                      onChange={(event) => updateMembership(item.id, { href: event.target.value })}
                      placeholder="https://partner-site.com (optional)"
                      aria-label={`${item.label || "Membership"} link`}
                      className="field h-9 w-full min-w-0 py-0 pl-8 text-[12px]"
                    />
                  </label>
                </div>
              </div>
            ))}

            <AddRowButton
              label="Add membership logo"
              onClick={() =>
                setFooter({
                  membership: [
                    ...footer.membership,
                    { id: makeId("mem"), label: "New logo", image: "", href: "", visible: true },
                  ],
                })
              }
            />
          </div>
        </AdminCard>

        <AdminCard
          title="Follow Us"
          description="Social icons in the footer. Choose an icon, paste the profile link, add or remove networks."
        >
          <div className="space-y-2.5">
            {footer.socials.map((item, index) => (
              <div key={item.id} className="rounded-xl border border-ink-100 bg-ink-50/40 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-[10px] font-bold text-ink-400 ring-1 ring-ink-100">
                    {index + 1}
                  </span>
                  <select
                    value={item.icon}
                    onChange={(event) => updateSocial(item.id, { icon: event.target.value as SocialIcon })}
                    aria-label={`${item.label || "Social"} icon`}
                    className="field h-9 w-[120px] shrink-0 py-0 text-[12px] font-semibold"
                  >
                    {socialOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <input
                    value={item.label}
                    onChange={(event) => updateSocial(item.id, { label: event.target.value })}
                    placeholder="Facebook"
                    aria-label={`Social ${index + 1} label`}
                    className="field h-9 min-w-0 flex-1 py-0 text-[12.5px]"
                  />
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.visible}
                    aria-label={`${item.visible ? "Hide" : "Show"} ${item.label || "social link"}`}
                    onClick={() => updateSocial(item.id, { visible: !item.visible })}
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition",
                      item.visible ? "text-brand-600 hover:bg-brand-50" : "text-ink-300 hover:bg-ink-100"
                    )}
                  >
                    {item.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <IconButton
                    label={`Duplicate ${item.label || "social link"}`}
                    onClick={() => {
                      const socials = duplicateItem(footer.socials, index, "social");
                      socials[index + 1] = { ...socials[index + 1], label: `${item.label} copy` };
                      setFooter({ socials });
                    }}
                  >
                    <Copy size={14} />
                  </IconButton>
                  <IconButton
                    label={`Delete ${item.label || "social link"}`}
                    tone="danger"
                    onClick={() => setFooter({ socials: footer.socials.filter((row) => row.id !== item.id) })}
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
                <input
                  value={item.href}
                  onChange={(event) => updateSocial(item.id, { href: event.target.value })}
                  placeholder="https://facebook.com/your-page"
                  aria-label={`${item.label || "Social"} profile link`}
                  className="field mt-1.5 h-9 w-full min-w-0 py-0 text-[12px]"
                />
              </div>
            ))}

            <AddRowButton
              label="Add social link"
              onClick={() =>
                setFooter({
                  socials: [
                    ...footer.socials,
                    {
                      id: makeId("social"),
                      label: "Facebook",
                      href: "https://",
                      icon: "facebook",
                      visible: true,
                    },
                  ],
                })
              }
            />
          </div>
        </AdminCard>
      </div>

      <p className="text-[11px] text-ink-400">
        Footer changes save in this browser. Membership logos can use a local path such as{" "}
        <code className="rounded bg-ink-100 px-1 py-0.5">/images/membership/bcs.png</code> or a full image URL.
      </p>
    </div>
  );
}
