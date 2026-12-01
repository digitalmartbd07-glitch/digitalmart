import { notFound, redirect } from "next/navigation";
import { OrderDocument, type DocumentKind } from "@/components/documents/order-document";
import { getSessionUser } from "@/lib/server/auth";
import { getDocumentSettings } from "@/lib/server/document-store";
import { findOrderByNumber, toClientOrder } from "@/lib/server/orders";

export const instant = false;

const KINDS: Record<string, DocumentKind> = {
  invoice: "invoice",
  challan: "challan",
  "packing-slip": "packing-slip",
};

export default async function OrderDocumentPage({
  params,
}: {
  params: Promise<{ orderNumber: string; doc: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "admin" && user.role !== "editor") notFound();

  const { orderNumber, doc } = await params;
  const kind = KINDS[doc];
  if (!kind) notFound();

  const order = await findOrderByNumber(decodeURIComponent(orderNumber));
  if (!order) notFound();

  const settings = await getDocumentSettings();

  return <OrderDocument order={toClientOrder(order)} kind={kind} settings={settings} />;
}
