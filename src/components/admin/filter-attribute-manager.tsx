"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Search, Trash2, X } from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import { catalogId, type FilterAttribute } from "@/lib/catalog";
import { AdminCard } from "./ui";

function AttributeRow({
  attribute,
  usage,
  index,
  count,
}: {
  attribute: FilterAttribute;
  usage: number;
  index: number;
  count: number;
}) {
  const { saveAttribute, moveAttribute, deleteAttribute } = useCatalog();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(attribute.name);
  const [values, setValues] = useState(attribute.values.join(", "));

  const commit = () => {
    const nextValues = values
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (name.trim()) saveAttribute({ ...attribute, name: name.trim(), values: nextValues });
    setEditing(false);
  };

  return (
    <div className="rounded-xl border border-ink-100 bg-ink-50/40 p-3 transition hover:border-ink-200">
      <div className="flex flex-wrap items-center gap-2">
        {editing ? (
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label="Attribute name"
            className="field h-8 min-w-0 py-0 text-[12.5px] font-semibold sm:max-w-[220px]"
            autoFocus
          />
        ) : (
          <span className="text-[13px] font-bold text-ink-900">{attribute.name}</span>
        )}
        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-ink-400 ring-1 ring-ink-100">
          {attribute.values.length} values
        </span>
        <span
          className={
            usage > 0
              ? "rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-100"
              : "rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-ink-400 ring-1 ring-ink-100"
          }
        >
          {usage > 0 ? `Used by ${usage} product${usage === 1 ? "" : "s"}` : "Not used yet"}
        </span>
        <span className="ml-auto flex items-center gap-0.5">
          {editing ? (
            <>
              <button
                type="button"
                onClick={commit}
                className="rounded-lg bg-brand-700 px-2.5 py-1.5 text-[11px] font-bold text-white"
              >
                Save
              </button>
              <button
                type="button"
                aria-label="Cancel editing"
                onClick={() => {
                  setName(attribute.name);
                  setValues(attribute.values.join(", "));
                  setEditing(false);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100"
              >
                <X size={13} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                aria-label={`Move ${attribute.name} up`}
                disabled={index === 0}
                onClick={() => moveAttribute(attribute.id, -1)}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 disabled:opacity-30"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                aria-label={`Move ${attribute.name} down`}
                disabled={index === count - 1}
                onClick={() => moveAttribute(attribute.id, 1)}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 disabled:opacity-30"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700"
              >
                Edit
              </button>
              <button
                type="button"
                aria-label={`Delete ${attribute.name}`}
                onClick={() => {
                  if (window.confirm(`Delete the saved attribute "${attribute.name}"?`)) deleteAttribute(attribute.id);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={13} />
              </button>
            </>
          )}
        </span>
      </div>
      {editing ? (
        <input
          value={values}
          onChange={(event) => setValues(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && commit()}
          placeholder="Comma separated values, e.g. 8 GB, 16 GB, 32 GB"
          aria-label="Attribute values"
          className="field mt-2 h-9 w-full py-0 text-[12px]"
        />
      ) : (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {attribute.values.map((value) => (
            <span key={value} className="rounded-md bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-ink-600 ring-1 ring-ink-100">
              {value}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function FilterAttributeManager() {
  const { mounted, attributes, products, saveAttribute } = useCatalog();
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = attributes.filter(
    (attribute) => !q || attribute.name.toLowerCase().includes(q) || attribute.values.some((value) => value.toLowerCase().includes(q))
  );

  const usageOf = (attribute: FilterAttribute) =>
    products.filter((product) =>
      product.adminSpecs.some(
        (spec) => spec.name.trim().toLowerCase() === attribute.name.trim().toLowerCase() && spec.value.trim()
      )
    ).length;

  const add = () => {
    if (!name.trim()) return;
    if (attributes.some((attribute) => attribute.name.toLowerCase() === name.trim().toLowerCase())) {
      window.alert("That attribute already exists.");
      return;
    }
    saveAttribute({ id: catalogId("attr"), name: name.trim(), values: [] });
    setName("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Catalog</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Filter attributes</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Reusable specification / filter attribute names and their values. Saved attributes appear as suggestions in
            the Add / Edit Product form, and used ones show as storefront filters in this order.
          </p>
        </div>
        <label className="relative block w-full max-w-xs">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search attributes or values…"
            className="field h-9 w-full py-0 pl-9 text-[12.5px]"
          />
        </label>
      </div>

      <AdminCard title="Saved attributes" description={`${attributes.length} reusable attributes.`}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && add()}
            placeholder="New attribute name (e.g. Storage type)"
            aria-label="New attribute name"
            className="field h-9 min-w-0 flex-1 py-0 text-[12.5px] sm:max-w-[300px]"
          />
          <button
            type="button"
            onClick={add}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 to-brand-600 px-3.5 py-2 text-[11.5px] font-bold text-white transition hover:from-brand-800 hover:to-brand-700"
          >
            <Plus size={13} /> Save attribute
          </button>
        </div>
        <div className="space-y-2">
          {!mounted ? (
            [0, 1, 2].map((index) => <div key={index} className="h-16 animate-pulse rounded-xl bg-ink-100" />)
          ) : filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center text-[12px] text-ink-500">
              {q ? `Nothing matches “${query}”.` : "No saved attributes yet."}
            </p>
          ) : (
            filtered.map((attribute) => (
              <AttributeRow
                key={attribute.id}
                attribute={attribute}
                usage={usageOf(attribute)}
                index={attributes.findIndex((item) => item.id === attribute.id)}
                count={attributes.length}
              />
            ))
          )}
        </div>
      </AdminCard>
    </div>
  );
}
