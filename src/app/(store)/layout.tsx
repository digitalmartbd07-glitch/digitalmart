import { Suspense } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ChatWidget } from "@/components/chat/chat-widget";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { VisitTracker } from "@/components/visit-tracker";
import { SitePopup } from "@/components/popup/site-popup";
import { WelcomeOverlay } from "@/components/auth/welcome-overlay";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <WelcomeOverlay />
      <Suspense fallback={null}>
        <AnalyticsTracker />
        <VisitTracker />
      </Suspense>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <ChatWidget />
      <SitePopup />
    </>
  );
}
