"use client";

import { Check, Globe, PencilLine, RotateCcw, Save, Undo2 } from "lucide-react";
import { useSiteSettings } from "@/components/site-settings-provider";
import { AdminCard, AdminImageInput, AdminInput, Toggle } from "./ui";

export function SeoEditor() {
  const { mounted, settings, draft, dirty, beginDraft, updateDraft, commitDraft, discardDraft } = useSiteSettings();
  const current = draft ?? settings;
  const seo = current.seo;
  const editing = draft !== null;

  const patch = (partial: Partial<typeof seo>) =>
    updateDraft((previous) => ({ ...previous, seo: { ...previous.seo, ...partial } }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Search</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">SEO & search</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Titles, descriptions and verification codes used across the storefront, plus the sitemap and robots rules.
            Nothing changes on the live site until you press Save.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <button
                type="button"
                onClick={discardDraft}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-ink-700 transition hover:border-red-200 hover:text-red-600"
              >
                <Undo2 size={13} /> Discard
              </button>
              <button
                type="button"
                onClick={commitDraft}
                disabled={!dirty}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-[11.5px] font-bold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Save size={13} /> Save changes
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={beginDraft}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-br from-[#ef4a23] to-[#ff6a3d] px-3.5 py-2 text-[11.5px] font-bold text-white shadow-[0_6px_16px_rgba(239,74,35,0.28)]"
            >
              <PencilLine size={13} /> Edit SEO
            </button>
          )}
        </div>
      </div>

      {!mounted ? (
        <div className="h-64 animate-pulse rounded-2xl bg-ink-100" />
      ) : (
        <>
          <AdminCard title="Google result preview" description="How the home page can appear in search results.">
            <div className="max-w-xl rounded-xl border border-ink-100 bg-white p-4">
              <p className="text-[12px] text-ink-600">https://digitalmartbd.com</p>
              <p className="mt-0.5 text-[16px] font-semibold leading-snug text-[#1a0dab]">
                {seo.siteTitle || "DigitalMart BD"}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-500">
                {seo.description || "Add a meta description to control this snippet."}
              </p>
            </div>
            {seo.noindex && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[11.5px] font-semibold text-red-600">
                Search engines are currently told not to index the store. Turn “Allow search engines” back on before launch.
              </p>
            )}
          </AdminCard>

          <AdminCard
            title="Site-wide metadata"
            description="Used by every page that does not set its own title or description."
            action={
              editing ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                  <PencilLine size={12} /> Editing — press Save to publish
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <Check size={12} /> Live
                </span>
              )
            }
          >
            <fieldset disabled={!editing} className="grid gap-3 sm:grid-cols-2 disabled:opacity-70">
              <AdminInput label="Site title" value={seo.siteTitle} onChange={(siteTitle) => patch({ siteTitle })} hint="Shown on the home page and shared links." />
              <AdminInput label="Title template" value={seo.titleTemplate} onChange={(titleTemplate) => patch({ titleTemplate })} hint="%s is replaced with the page title." />
              <div className="sm:col-span-2">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Meta description</span>
                  <textarea
                    value={seo.description}
                    onChange={(event) => patch({ description: event.target.value })}
                    rows={3}
                    className="field w-full py-2 text-[12.5px]"
                  />
                  <span className="mt-1 block text-[10.5px] text-ink-400">
                    {seo.description.length} characters — aim for 140–160.
                  </span>
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">Keywords</span>
                  <textarea
                    value={seo.keywords}
                    onChange={(event) => patch({ keywords: event.target.value })}
                    rows={2}
                    placeholder="laptop price in bangladesh, gaming laptop bd, …"
                    className="field w-full py-2 text-[12.5px]"
                  />
                  <span className="mt-1 block text-[10.5px] text-ink-400">Comma separated.</span>
                </label>
              </div>
              <AdminImageInput label="Social share image" value={seo.ogImage} onChange={(ogImage) => patch({ ogImage })} hint="Used for Open Graph and Twitter cards." />
              <AdminInput label="Twitter / X handle" value={seo.twitterHandle} onChange={(twitterHandle) => patch({ twitterHandle })} placeholder="@digitalmartbd" />
              <AdminInput label="Google verification" value={seo.googleVerification} onChange={(googleVerification) => patch({ googleVerification })} hint="Content of the google-site-verification meta tag." />
              <AdminInput label="Bing verification" value={seo.bingVerification} onChange={(bingVerification) => patch({ bingVerification })} hint="msvalidate.01 code from Bing Webmaster Tools." />
              <div className="flex items-center justify-between rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-2.5 sm:col-span-2">
                <span className="text-[12px] font-semibold text-ink-700">Allow search engines to index the store</span>
                <Toggle checked={!seo.noindex} onChange={(allow) => patch({ noindex: !allow })} label="Allow search engines" />
              </div>
            </fieldset>
          </AdminCard>

          <AdminCard title="Sitemap & robots" description="Generated automatically from your live catalogue and published content.">
            <div className="grid gap-3 sm:grid-cols-2">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-xl border border-ink-100 bg-white px-3.5 py-3 text-[12px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                <Globe size={15} className="text-brand-600" /> /sitemap.xml
              </a>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-xl border border-ink-100 bg-white px-3.5 py-3 text-[12px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                <RotateCcw size={15} className="text-brand-600" /> /robots.txt
              </a>
            </div>
            <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[11px] leading-relaxed text-ink-500">
              The sitemap lists every active product, visible category and brand, published blog post, custom page and
              the main storefront routes. Submit it once in Google Search Console and Bing Webmaster Tools.
            </p>
          </AdminCard>
        </>
      )}
    </div>
  );
}
