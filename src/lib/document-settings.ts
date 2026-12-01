import { brand } from "@/lib/brand";

export type DocumentLayout = {
  title: string;
  subtitle: string;
  note: string;
  bullets: string[];
  signaturePrimaryLabel: string;
  signaturePrimaryCaption: string;
  signatureSecondaryLabel: string;
  signatureSecondaryCaption: string;
};

export type DocumentSettings = {
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyWebsite: string;
  invoice: DocumentLayout;
  challan: DocumentLayout;
  packingSlip: DocumentLayout;
};

export const DEFAULT_DOCUMENT_SETTINGS: DocumentSettings = {
  companyAddress: brand.address.oneLine,
  companyPhone: brand.supportPhone,
  companyEmail: brand.supportEmail,
  companyWebsite: "digitalmartbd.com",
  invoice: {
    title: "Invoice",
    subtitle: "Money receipt & tax invoice",
    note: "",
    bullets: [
      "Please check product, quantity and condition at the time of delivery.",
      "7-day replacement window on manufacturing defects with the invoice and original packaging.",
      "This invoice is computer generated and needs no seal.",
    ],
    signaturePrimaryLabel: "Prepared by",
    signaturePrimaryCaption: "Name & signature",
    signatureSecondaryLabel: "Authorised signature",
    signatureSecondaryCaption: `For ${brand.name}`,
  },
  challan: {
    title: "Delivery challan",
    subtitle: "Goods accompanying the delivery",
    note: "This delivery challan is not a money receipt. Please verify every item and quantity before signing. Any shortage or damage must be noted on this challan at the time of delivery.",
    bullets: [],
    signaturePrimaryLabel: "Received by customer",
    signaturePrimaryCaption: "Name, signature & date",
    signatureSecondaryLabel: "Delivered by",
    signatureSecondaryCaption: "Name, signature & date",
  },
  packingSlip: {
    title: "Packing slip",
    subtitle: "Warehouse packing checklist",
    note: "Warehouse copy — prices are intentionally hidden. Confirm the item name and quantity of every line, tick the packed box, then seal the parcel and attach the invoice inside.",
    bullets: [],
    signaturePrimaryLabel: "Packed by",
    signaturePrimaryCaption: "Name & signature",
    signatureSecondaryLabel: "Checked by",
    signatureSecondaryCaption: "Name & signature",
  },
};

const clean = (value: unknown, max: number, fallback: string) => {
  const text = typeof value === "string" ? value.trim().slice(0, max) : "";
  return text || fallback;
};

const cleanBullets = (value: unknown, fallback: string[] = []) => {
  const list = Array.isArray(value) ? value : [];
  const bullets = list
    .map((entry) => (typeof entry === "string" ? entry.trim().slice(0, 300) : ""))
    .filter(Boolean)
    .slice(0, 10);
  return bullets.length ? bullets : fallback;
};

function mergeLayout(input: unknown, fallback: DocumentLayout): DocumentLayout {
  const data = (input ?? {}) as Partial<DocumentLayout>;
  return {
    title: clean(data.title, 80, fallback.title),
    subtitle: clean(data.subtitle, 120, fallback.subtitle),
    note: typeof data.note === "string" ? data.note.trim().slice(0, 1500) : fallback.note,
    bullets: cleanBullets(data.bullets, fallback.bullets),
    signaturePrimaryLabel: clean(data.signaturePrimaryLabel, 80, fallback.signaturePrimaryLabel),
    signaturePrimaryCaption: clean(data.signaturePrimaryCaption, 80, fallback.signaturePrimaryCaption),
    signatureSecondaryLabel: clean(data.signatureSecondaryLabel, 80, fallback.signatureSecondaryLabel),
    signatureSecondaryCaption: clean(data.signatureSecondaryCaption, 80, fallback.signatureSecondaryCaption),
  };
}

export function mergeDocumentSettings(input: unknown): DocumentSettings {
  const data = (input ?? {}) as Partial<DocumentSettings>;
  const defaults = DEFAULT_DOCUMENT_SETTINGS;
  return {
    companyAddress: clean(data.companyAddress, 300, defaults.companyAddress),
    companyPhone: clean(data.companyPhone, 60, defaults.companyPhone),
    companyEmail: clean(data.companyEmail, 160, defaults.companyEmail),
    companyWebsite: clean(data.companyWebsite, 120, defaults.companyWebsite),
    invoice: mergeLayout(data.invoice, defaults.invoice),
    challan: mergeLayout(data.challan, defaults.challan),
    packingSlip: mergeLayout(data.packingSlip, defaults.packingSlip),
  };
}
