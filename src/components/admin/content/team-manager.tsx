"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import { useContent } from "@/components/content-provider";
import { contentId, nextOrder, type TeamMember } from "@/lib/content";
import { AdminCard, AdminInput } from "../ui";

export function TeamManager() {
  const { mounted, team, saveTeamMember, deleteTeamMember, moveTeamMember } = useContent();
  const [draft, setDraft] = useState<TeamMember | null>(null);
  const ordered = [...team].sort((a, b) => a.order - b.order);

  const patch = (partial: Partial<TeamMember>) => setDraft((previous) => (previous ? { ...previous, ...partial } : previous));

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) {
      window.alert("Team member name is required.");
      return;
    }
    saveTeamMember(draft);
    setDraft(null);
  };

  const duplicate = (member: TeamMember) => {
    saveTeamMember({
      ...member,
      id: contentId("team"),
      name: `${member.name} (copy)`.trim(),
      order: nextOrder(team),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Team members</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Shown in the team section of the About page. Use the arrows to change the display order.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setDraft({
              id: contentId("team"),
              name: "",
              role: "",
              image: "",
              bio: "",
              email: "",
              linkedin: "",
              order: nextOrder(team),
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white"
        >
          <Plus size={13} /> Add member
        </button>
      </div>

      {draft && (
        <AdminCard
          title={draft.name ? `Editing: ${draft.name}` : "New team member"}
          description="Photo URL, role, short bio and contact links."
          action={
            <div className="flex items-center gap-2">
              <button type="button" onClick={save} className="rounded-lg bg-brand-700 px-3 py-1.5 text-[11.5px] font-bold text-white">
                Save member
              </button>
              <button type="button" onClick={() => setDraft(null)} aria-label="Close editor" className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100">
                <X size={14} />
              </button>
            </div>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminInput label="Full name *" value={draft.name} onChange={(name) => patch({ name })} />
            <AdminInput label="Role" value={draft.role} onChange={(role) => patch({ role })} />
            <AdminInput label="Photo URL" value={draft.image} onChange={(image) => patch({ image })} hint="Leave blank to show initials." />
            <AdminInput label="Email" value={draft.email} onChange={(email) => patch({ email })} />
            <AdminInput label="LinkedIn / profile URL" value={draft.linkedin} onChange={(linkedin) => patch({ linkedin })} />
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Short bio</span>
              <textarea value={draft.bio} onChange={(event) => patch({ bio: event.target.value })} rows={3} className="field w-full py-2 text-[12.5px]" />
            </label>
          </div>
        </AdminCard>
      )}

      <AdminCard title="Team" description={`${team.length} members`}>
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-12 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {ordered.map((member, index) => (
              <div key={member.id} className="flex flex-wrap items-center gap-2.5 rounded-xl border border-ink-100 bg-white px-3 py-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 text-[11px] font-extrabold text-brand-700">
                  {member.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin-supplied team photo
                    <img src={member.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    member.name
                      .split(" ")
                      .map((part) => part.charAt(0))
                      .slice(0, 2)
                      .join("")
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-bold text-ink-900">{member.name}</p>
                  <p className="truncate text-[10.5px] text-ink-400">
                    {member.role || "No role yet"}
                    {member.email && ` · ${member.email}`}
                  </p>
                </div>
                <div className="flex items-center">
                  <button type="button" aria-label={`Move ${member.name} up`} disabled={index === 0} onClick={() => moveTeamMember(member.id, -1)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100 disabled:opacity-30 disabled:hover:bg-transparent">
                    <ArrowUp size={13} />
                  </button>
                  <button type="button" aria-label={`Move ${member.name} down`} disabled={index === ordered.length - 1} onClick={() => moveTeamMember(member.id, 1)} className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100 disabled:opacity-30 disabled:hover:bg-transparent">
                    <ArrowDown size={13} />
                  </button>
                  <button type="button" aria-label={`Duplicate ${member.name}`} onClick={() => duplicate(member)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
                    <Copy size={14} />
                  </button>
                  <button type="button" aria-label={`Edit ${member.name}`} onClick={() => setDraft(member)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${member.name}`}
                    onClick={() => {
                      if (window.confirm(`Remove ${member.name} from the team?`)) deleteTeamMember(member.id);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
            {ordered.length === 0 && (
              <p className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500">
                <Users size={14} /> No team members yet.
              </p>
            )}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
