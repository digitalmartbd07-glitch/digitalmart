import Link from "next/link";
import { brand } from "@/lib/brand";
import { formatBDT } from "@/lib/data";
import type { DocumentSettings } from "@/lib/document-settings";
import type { ClientOrder } from "@/lib/order-types";
import { ORDER_STATUS_LABELS } from "@/lib/order-types";
import { PrintButton } from "./print-button";

export type DocumentKind = "invoice" | "challan" | "packing-slip";

const DOC_META: Record<DocumentKind, { title: string; subtitle: string; href: string }> = {
  invoice: { title: "Invoice", subtitle: "Money receipt & tax invoice", href: "invoice" },
  challan: { title: "Delivery challan", subtitle: "Goods accompanying the delivery", href: "challan" },
  "packing-slip": { title: "Packing slip", subtitle: "Warehouse packing checklist", href: "packing-slip" },
};

const printCss = `
@page { size: A4; margin: 12mm; }
@media print {
  .doc-toolbar { display: none !important; }
  .doc-shell { background: #fff !important; padding: 0 !important; }
  .doc-page { box-shadow: none !important; border: 0 !important; border-radius: 0 !important; margin: 0 !important; max-width: none !important; }
  body { background: #fff !important; }
  .doc-check { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
`;

const formatDate = (value: string | Date) =>
  new Date(value).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatDay = (value: string | Date) =>
  new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric" });

export function OrderDocument({
  order,
  kind,
  settings,
}: {
  order: ClientOrder;
  kind: DocumentKind;
  settings: DocumentSettings;
}) {
  const layout = kind === "invoice" ? settings.invoice : kind === "challan" ? settings.challan : settings.packingSlip;
  const showPrices = kind === "invoice";
  const itemsSubtotal = order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalUnits = order.items.reduce((sum, item) => sum + item.qty, 0);
  const lineCount = order.items.length;

  return (
    <div className="doc-shell min-h-screen bg-[#f4f6fa] px-4 py-6 print:p-0">
      <style dangerouslySetInnerHTML={{ __html: printCss }} />

      <div className="doc-toolbar mx-auto mb-5 flex max-w-[860px] flex-wrap items-center gap-2">
        <Link
          href={`/admin/orders?q=${encodeURIComponent(order.orderNumber)}`}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[12px] font-semibold text-slate-600 transition hover:border-slate-400"
        >
          Back to orders
        </Link>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(DOC_META) as DocumentKind[]).map((entry) => (
            <Link
              key={entry}
              href={`/documents/${encodeURIComponent(order.orderNumber)}/${DOC_META[entry].href}`}
              className={
                entry === kind
                  ? "rounded-lg bg-[#ef4a23] px-3.5 py-2 text-[12px] font-bold text-white"
                  : "rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[12px] font-semibold text-slate-600 transition hover:border-slate-400"
              }
            >
              {DOC_META[entry].title}
            </Link>
          ))}
        </div>
        <div className="ml-auto">
          <PrintButton />
        </div>
      </div>

      <article className="doc-page mx-auto max-w-[860px] rounded-xl border border-slate-200 bg-white px-10 py-8 shadow-sm print:px-0 print:py-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-[#0b1a2a] pb-4">
          <div className="min-w-[240px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- print document needs the crisp bundled wordmark */}
            <img src="/images/brand/dm-wordmark-admin.svg" alt={brand.name} className="h-9 w-auto" />
            <p className="mt-2.5 max-w-[320px] text-[11px] leading-relaxed text-slate-500">{settings.companyAddress}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              Hotline {settings.companyPhone} · {settings.companyEmail}
            </p>
            <p className="text-[11px] text-slate-500">{settings.companyWebsite}</p>
          </div>
          <div className="text-right">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#ef4a23]">{layout.subtitle}</p>
            <p className="mt-0.5 text-[24px] font-extrabold leading-tight tracking-tight text-[#0b1a2a]">{layout.title}</p>
            <p className="mt-1 text-[13px] font-bold text-slate-700">{order.orderNumber}</p>
            <p className="text-[11px] text-slate-500">Issued {formatDate(order.createdAt)}</p>
            <p className="text-[11px] text-slate-500">Status: {ORDER_STATUS_LABELS[order.status]}</p>
          </div>
        </header>

        <section className={`mt-5 grid gap-3 ${showPrices ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Billed to</p>
            <p className="mt-1 text-[12.5px] font-bold text-slate-800">{order.customer.name}</p>
            <p className="text-[11px] leading-relaxed text-slate-500">
              {order.customer.phone}
              {order.customer.email ? <><br />{order.customer.email}</> : null}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Deliver to</p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-600">
              {order.customer.address}
              {order.customer.area ? `, ${order.customer.area}` : ""}
              {order.customer.city ? `, ${order.customer.city}` : ""}
            </p>
            {order.customer.note && <p className="mt-1 text-[10.5px] italic text-slate-400">Note: {order.customer.note}</p>}
          </div>
          {showPrices && (
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Payment</p>
              <p className="mt-1 text-[12.5px] font-bold text-slate-800">{order.payment.label}</p>
              <p className="text-[11px] capitalize text-slate-500">{order.payment.status}</p>
              {order.payment.trxId && <p className="text-[11px] text-slate-500">TrxID {order.payment.trxId}</p>}
            </div>
          )}
        </section>

        <table className="mt-5 w-full border-collapse text-left">
          <thead>
            <tr className="bg-slate-50">
              <th className="border border-slate-200 px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                #
              </th>
              <th className="border border-slate-200 px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                Description
              </th>
              <th className="border border-slate-200 px-2.5 py-2 text-center text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                Qty
              </th>
              {showPrices ? (
                <>
                  <th className="border border-slate-200 px-2.5 py-2 text-right text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    Unit price
                  </th>
                  <th className="border border-slate-200 px-2.5 py-2 text-right text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    Amount
                  </th>
                </>
              ) : (
                <th className="doc-check border border-slate-200 px-2.5 py-2 text-center text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  {kind === "challan" ? "Checked" : "Packed"}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={item.slug}>
                <td className="border border-slate-200 px-2.5 py-2 text-[11.5px] text-slate-400">{index + 1}</td>
                <td className="border border-slate-200 px-2.5 py-2">
                  <span className="block text-[12.5px] font-semibold text-slate-800">{item.name}</span>
                  <span className="block text-[10px] text-slate-400">{item.slug}</span>
                </td>
                <td className="border border-slate-200 px-2.5 py-2 text-center text-[12.5px] font-bold text-slate-700">
                  {item.qty}
                </td>
                {showPrices ? (
                  <>
                    <td className="border border-slate-200 px-2.5 py-2 text-right text-[12px] text-slate-600">
                      {formatBDT(item.price)}
                    </td>
                    <td className="border border-slate-200 px-2.5 py-2 text-right text-[12px] font-semibold text-slate-800">
                      {formatBDT(item.price * item.qty)}
                    </td>
                  </>
                ) : (
                  <td className="doc-check border border-slate-200 px-2.5 py-2 text-center">
                    <span className="inline-block h-4 w-4 rounded-[3px] border border-slate-400" />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {showPrices ? (
          <div className="mt-4 flex justify-end">
            <div className="w-[280px] space-y-1 text-[12px]">
              <p className="flex justify-between text-slate-500">
                <span>Items subtotal</span>
                <span>{formatBDT(order.subtotal || itemsSubtotal)}</span>
              </p>
              {order.discount > 0 && (
                <p className="flex justify-between text-emerald-600">
                  <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>
                  <span>-{formatBDT(order.discount)}</span>
                </p>
              )}
              <p className="flex justify-between text-slate-500">
                <span>Delivery — {order.delivery.label}</span>
                <span>{formatBDT(order.delivery.charge)}</span>
              </p>
              <p className="flex justify-between border-t border-slate-300 pt-1.5 text-[14px] font-extrabold text-[#0b1a2a]">
                <span>Total payable</span>
                <span>{formatBDT(order.total)}</span>
              </p>
              <p className="text-right text-[10px] text-slate-400">All amounts in Bangladeshi Taka (BDT).</p>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Delivery</p>
              <p className="mt-1 text-[12px] font-semibold text-slate-700">
                {order.delivery.label}
                {order.delivery.eta ? ` · ${order.delivery.eta}` : ""}
              </p>
              <p className="text-[11px] text-slate-500">
                {kind === "challan" ? "Courier / vehicle: ____________________" : "Dispatch date: ____________________"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Package</p>
              <p className="mt-1 text-[12px] font-semibold text-slate-700">
                {totalUnits} unit{totalUnits === 1 ? "" : "s"} across {lineCount} line{lineCount === 1 ? "" : "s"}
              </p>
              <p className="text-[11px] text-slate-500">Seal number: ____________________</p>
            </div>
          </div>
        )}

        <section className="mt-5 space-y-1.5 text-[10.5px] leading-relaxed text-slate-500">
          {layout.note && <p>{layout.note}</p>}
          {kind === "invoice" && layout.bullets.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-4">
              {layout.bullets.map((line, index) => (
                <li key={`${index}-${line.slice(0, 12)}`}>{line}</li>
              ))}
            </ul>
          )}
        </section>

        <footer className="mt-8 grid gap-6 border-t border-slate-200 pt-6 text-[11px] text-slate-500 sm:grid-cols-2">
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {layout.signaturePrimaryLabel}
            </p>
            <p className="mt-6 border-t border-slate-300 pt-1">{layout.signaturePrimaryCaption}</p>
          </div>
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {layout.signatureSecondaryLabel}
            </p>
            <p className="mt-6 border-t border-slate-300 pt-1">{layout.signatureSecondaryCaption}</p>
          </div>
        </footer>

        <p className="mt-6 text-center text-[9.5px] text-slate-400">
          {brand.name} · {settings.companyAddress} · Hotline {settings.companyPhone} · {formatDay(new Date())}
        </p>
      </article>
    </div>
  );
}
