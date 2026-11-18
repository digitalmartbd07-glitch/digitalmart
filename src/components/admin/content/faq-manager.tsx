"use client";

import { useMemo, useState } from "react";
import { HelpCircle, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useContent } from "@/components/content-provider";
import { contentId, type FaqItem } from "@/lib/content";
import { AdminCard, AdminInput } from "../ui";
import { cn } from "@/lib/utils";

export function FaqManager() {
  const { mounted, faqs, saveFaq, deleteFaq } = useContent();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<FaqItem | null>(null);

  const categories = useMemo(() => [...new Set(faqs.map((faq) => faq.category))], [faqs]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (faq) =>
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q) ||
        faq.category.toLowerCase().includes(q)
    );
  }, [faqs, query]);

  const patch = (partial: Partial<FaqItem>) => setDraft((previous) => (previous ? { ...previous, ...partial } : previous));

  const save = () => {
    if (!draft) return;
    if (!draft.question.trim() || !draft.answer.trim()) {
      window.alert("Question and answer are both required.");
      return;
    }
    saveFaq({ ...draft, category: draft.category.trim() || "General" });
    setDraft(null);
  };

  const newFaq = () =>
    setDraft({ id: contentId("faq"), category: categories[0] ?? "General", question: "", answer: "", published: true });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">FAQ manager</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Questions are grouped by category on the live FAQ page. Publish or unpublish each answer.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative block w-52">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search questions…" className="field h-9 w-full py-0 pl-9 text-[12.5px]" />
          </label>
          <button type="button" onClick={newFaq} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white">
            <Plus size={13} /> Add question
          </button>
        </div>
      </div>

      {draft && (
        <AdminCard
          title={draft.question ? "Edit question" : "New question"}
          description="Category groups the row on the FAQ page."
          action={
            <div className="flex items-center gap-2">
              <button type="button" onClick={save} className="rounded-lg bg-brand-700 px-3 py-1.5 text-[11.5px] font-bold text-white">
                Save question
              </button>
              <button type="button" onClick={() => setDraft(null)} aria-label="Close editor" className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100">
                <X size={14} />
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Category</span>
                <input
                  list="faq-category-options"
                  value={draft.category}
                  onChange={(event) => patch({ category: event.target.value })}
                  className="field h-9 w-full py-0 text-[12.5px]"
                />
                <datalist id="faq-category-options">
                  {categories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
              </label>
              <AdminInput label="Question *" value={draft.question} onChange={(question) => patch({ question })} />
            </div>
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Answer *</span>
              <textarea value={draft.answer} onChange={(event) => patch({ answer: event.target.value })} rows={5} className="field w-full py-2 text-[12.5px]" />
            </label>
            <div className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5">
              <span className="text-[12px] font-semibold text-ink-700">Visible on the FAQ page</span>
              <button type="button" role="switch" aria-checked={draft.published} onClick={() => patch({ published: !draft.published })} className={cn("relative h-6 w-11 rounded-full transition", draft.published ? "bg-emerald-500" : "bg-ink-200")}>
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", draft.published ? "left-[22px]" : "left-0.5")} />
              </button>
            </div>
          </div>
        </AdminCard>
      )}

      <AdminCard title="All questions" description={`${faqs.length} questions · ${faqs.filter((faq) => faq.published).length} published`}>
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-14 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((faq) => (
              <div key={faq.id} className="flex flex-wrap items-start gap-2.5 rounded-xl border border-ink-100 bg-white px-3 py-2.5">
                <HelpCircle size={15} className="mt-0.5 text-ink-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-bold text-ink-900">{faq.question}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-500">{faq.answer}</p>
                  <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{faq.category}</p>
                </div>
                <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase", faq.published ? "bg-emerald-50 text-emerald-600" : "bg-ink-100 text-ink-400")}>
                  {faq.published ? "Live" : "Hidden"}
                </span>
                <button type="button" aria-label={`Edit ${faq.question}`} onClick={() => setDraft(faq)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100">
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${faq.question}`}
                  onClick={() => {
                    if (window.confirm("Delete this question?")) deleteFaq(faq.id);
                  }}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500">
                {query.trim() ? `No questions match “${query}”.` : "No questions yet — add your first one."}
              </p>
            )}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
