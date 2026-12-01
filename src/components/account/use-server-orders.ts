"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { ClientOrder } from "@/lib/order-types";

export function useServerOrders(enabled: boolean) {
  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading mirrors the account session while the request runs
    setLoading(true);
    apiFetch<{ orders: ClientOrder[] }>("/api/orders")
      .then((body) => {
        if (!active) return;
        setOrders(body.orders);
        setError("");
      })
      .catch((fetchError: unknown) => {
        if (!active) return;
        setError(fetchError instanceof Error ? fetchError.message : "Could not load your orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return { orders, loading, error };
}
