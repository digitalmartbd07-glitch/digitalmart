type GtagFunction = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFunction;
  }
}

// GA4 web stream "DigitalMart BD Web" — analytics.google.com account DIGITAL MART.
export const GA_MEASUREMENT_ID = "G-XNFZJHEEBC";

export function gaTrack(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", event, params);
}
