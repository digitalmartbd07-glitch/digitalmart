"use client";

import { useEffect, useState } from "react";
import { readAnalyticsEvents, subscribeAnalytics, type AnalyticsEvent } from "@/lib/analytics";

export function useAnalyticsEvents() {
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);

  useEffect(() => {
    const sync = () => setEvents(readAnalyticsEvents());
    sync();
    return subscribeAnalytics(sync);
  }, []);

  return events;
}
