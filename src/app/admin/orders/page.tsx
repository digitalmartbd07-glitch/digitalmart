import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersManager } from "@/components/admin/orders-manager";

export const metadata: Metadata = {
  title: "Orders",
};

// The manager reads ?status= and suspends until client search params resolve.
export const instant = false;

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={null}>
      <OrdersManager />
    </Suspense>
  );
}
