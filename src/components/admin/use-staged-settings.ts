"use client";

import { useSiteSettings } from "@/components/site-settings-provider";

export function useStagedSettings() {
  const {
    settings: committed,
    draft,
    beginDraft,
    update: commitUpdate,
    updateDraft,
    reset,
    commitDraft,
    discardDraft,
    dirty,
  } = useSiteSettings();

  const editing = draft !== null;
  const settings = draft ?? committed;
  const update = editing ? updateDraft : commitUpdate;

  return { settings, committed, editing, dirty, beginDraft, update, reset, commitDraft, discardDraft };
}
