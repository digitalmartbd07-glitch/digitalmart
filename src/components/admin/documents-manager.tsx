"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, RotateCcw, Save } from "lucide-react";
import { AdminCard } from "./ui";
import { apiFetch } from "@/lib/api-client";
import { DEFAULT_DOCUMENT_SETTINGS, type DocumentSettings } from "@/lib/document-settings";
import { cn } from "@/lib/utils";

type Tab = "company" | "invoice" | "challan" | "packing-slip";

const TABS: { id: Tab; label: string; doc?: "invoice" | "challan" | "packing-slip" }[] = [
  { id: "company", label: "Company details" },
  { id: "invoice", label: "Invoice", doc: "invoice" },
  { id: "challan", label: "Delivery challan", doc: "challan" },
  { id: "packing-slip", label: "Packing slip", doc: "packing-slip" },
];

const clone = (value: DocumentSettings): DocumentSettings => JSON.parse(JSON.stringify(value)) as DocumentSettings;

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field h-9 py-0 text-[12.5px]"
      />
    </label>
  );
}

function Area({
  label,
  value,
  onChange,
  rows = 3,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} className="field text-[12px]" />
      {hint && <span className="mt-1 block text-[10.5px] text-ink-400">{hint}</span>}
    </label>
  );
}

export function DocumentsManager() {
  const [tab, setTab] = useState<Tab>("company");
  const [draft, setDraft] = useState<DocumentSettings>(() => clone(DEFAULT_DOCUMENT_SETTINGS));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [latestOrder, setLatestOrder] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [docs, orders] = await Promise.all([
        apiFetch<{ settings: DocumentSettings }>("/api/admin/documents"),
        apiFetch<{ orders: { orderNumber: string }[] }>("/api/admin/orders?page=1").catch(() => null),
      ]);
      setDraft(clone(docs.settings));
      setLatestOrder(orders?.orders?.[0]?.orderNumber ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load document settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load once on mount
    void load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const body = await apiFetch<{ settings: DocumentSettings }>("/api/admin/documents", {
        method: "POST",
        body: JSON.stringify(draft),
      });
      setDraft(clone(body.settings));
      setNotice("Document layouts saved. Every invoice, challan and packing slip now uses this wording.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save document settings.");
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = () => {
    if (!window.confirm("Reset all three documents and company details to the default wording?")) return;
    setDraft(clone(DEFAULT_DOCUMENT_SETTINGS));
    setNotice("Defaults loaded in the form. Save to apply them to new printouts.");
  };

  const activeDoc = TABS.find((entry) => entry.id === tab)?.doc;
  const previewHref = activeDoc && latestOrder ? `/documents/${encodeURIComponent(latestOrder)}/${activeDoc}` : "";

  const updateLayout = (key: "invoice" | "challan" | "packingSlip", patch: Partial<DocumentSettings["invoice"]>) => {
    setDraft((current) => ({ ...current, [key]: { ...current[key], ...patch } }));
  };

  const layout =
    tab === "invoice" ? draft.invoice : tab === "challan" ? draft.challan : tab === "packing-slip" ? draft.packingSlip : null;
  const layoutKey = tab === "invoice" ? "invoice" : tab === "challan" ? "challan" : "packingSlip";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Sales</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Order documents</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Edit the wording on the printable invoice, delivery challan and packing slip — headings, notes, terms and
            signature lines. Changes apply to every order document immediately after saving.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {previewHref && (
            <a
              href={previewHref}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 py-2 text-[12px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-600"
            >
              <ExternalLink size={13} /> Preview
            </a>
          )}
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 py-2 text-[12px] font-semibold text-ink-700 transition hover:border-brand-300"
          >
            <RotateCcw size={13} /> Reset defaults
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || loading}
            className="btn btn-primary inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {saving ? "Saving…" : "Save documents"}
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] font-semibold text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11.5px] font-semibold text-emerald-700">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setTab(entry.id)}
            className={cn(
              "rounded-lg border px-3.5 py-2 text-[12px] font-semibold transition",
              tab === entry.id
                ? "border-brand-300 bg-brand-50 text-brand-700"
                : "border-ink-200 bg-white text-ink-600 hover:border-brand-200"
            )}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="flex items-center gap-2 py-8 text-[12px] text-ink-400">
          <Loader2 size={14} className="animate-spin" /> Loading document settings…
        </p>
      ) : tab === "company" ? (
        <AdminCard
          title="Company details"
          description="Printed across the top and bottom of all three documents."
        >
          <div className="grid gap-3 md:grid-cols-2">
            <Field
              label="Address line"
              value={draft.companyAddress}
              onChange={(companyAddress) => setDraft({ ...draft, companyAddress })}
            />
            <Field
              label="Hotline"
              value={draft.companyPhone}
              onChange={(companyPhone) => setDraft({ ...draft, companyPhone })}
            />
            <Field
              label="Support email"
              value={draft.companyEmail}
              onChange={(companyEmail) => setDraft({ ...draft, companyEmail })}
            />
            <Field
              label="Website"
              value={draft.companyWebsite}
              onChange={(companyWebsite) => setDraft({ ...draft, companyWebsite })}
            />
          </div>
        </AdminCard>
      ) : (
        <AdminCard title={layout ? `${layout.title} layout` : "Layout"} description="Saved wording appears on new printouts of this document.">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Document title" value={layout?.title ?? ""} onChange={(title) => updateLayout(layoutKey, { title })} />
            <Field
              label="Small subtitle (above title)"
              value={layout?.subtitle ?? ""}
              onChange={(subtitle) => updateLayout(layoutKey, { subtitle })}
            />
            <div className="md:col-span-2">
              <Area
                label="Note / terms paragraph"
                value={layout?.note ?? ""}
                onChange={(note) => updateLayout(layoutKey, { note })}
                rows={4}
                hint="Shown above the signature area. Leave blank to hide."
              />
            </div>
            {tab === "invoice" && (
              <div className="md:col-span-2">
                <Area
                  label="Invoice bullet points"
                  value={(layout?.bullets ?? []).join("\n")}
                  onChange={(value) =>
                    updateLayout("invoice", {
                      bullets: value
                        .split("\n")
                        .map((line) => line.trim())
                        .filter(Boolean),
                    })
                  }
                  rows={5}
                  hint="One bullet per line. Leave blank to hide the bullet list."
                />
              </div>
            )}
            <Field
              label="Left signature label"
              value={layout?.signaturePrimaryLabel ?? ""}
              onChange={(signaturePrimaryLabel) => updateLayout(layoutKey, { signaturePrimaryLabel })}
            />
            <Field
              label="Left signature caption"
              value={layout?.signaturePrimaryCaption ?? ""}
              onChange={(signaturePrimaryCaption) => updateLayout(layoutKey, { signaturePrimaryCaption })}
            />
            <Field
              label="Right signature label"
              value={layout?.signatureSecondaryLabel ?? ""}
              onChange={(signatureSecondaryLabel) => updateLayout(layoutKey, { signatureSecondaryLabel })}
            />
            <Field
              label="Right signature caption"
              value={layout?.signatureSecondaryCaption ?? ""}
              onChange={(signatureSecondaryCaption) => updateLayout(layoutKey, { signatureSecondaryCaption })}
            />
          </div>
          <p className="mt-3 text-[10.5px] text-ink-400">
            Item table, totals, delivery block and checkboxes are generated from each order automatically.
            {latestOrder ? ` Preview uses the latest order (${latestOrder}).` : " Preview appears once an order exists."}
          </p>
        </AdminCard>
      )}
    </div>
  );
}
