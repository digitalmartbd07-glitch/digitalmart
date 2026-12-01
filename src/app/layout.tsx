import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Hind_Siliguri, Inter, Manrope } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/store-provider";
import { AuthProvider } from "@/components/auth-provider";
import { SiteSettingsProvider } from "@/components/site-settings-provider";
import { CatalogProvider } from "@/components/catalog-provider";
import { ContentProvider } from "@/components/content-provider";
import { IdentityBridge } from "@/components/identity-bridge";
import { OptimizedImagesBridge } from "@/components/optimized-images-bridge";
import { NavigationProgress } from "@/components/navigation-progress";
import { FacebookPixel } from "@/components/facebook-pixel";
import { GoogleAnalytics } from "@/components/google-analytics";
import { getCatalogCategories } from "@/lib/server/catalog-store";
import { getContentState, getSiteSettingsState } from "@/lib/server/content-store";
import { defaultSiteSettings } from "@/lib/site-settings";
import { brand } from "@/lib/brand";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-bangla",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettingsState().catch(() => null);
  const seo = settings?.seo ?? defaultSiteSettings.seo;
  const keywords = seo.keywords
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean);
  return {
    metadataBase: new URL("https://digitalmartbd.com"),
    title: {
      default: seo.siteTitle,
      template: seo.titleTemplate || "%s | DigitalMart BD",
    },
    description: seo.description,
    keywords,
    openGraph: {
      type: "website",
      locale: "en_BD",
      siteName: "DigitalMart BD",
      url: "https://digitalmartbd.com",
      title: seo.siteTitle,
      description: seo.description,
      images: [
        {
          url: seo.ogImage || "/images/brand/og-cover.png",
          width: 1200,
          height: 630,
          alt: "DigitalMart BD — Secure | Smart | Digital",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.siteTitle,
      description: seo.description,
      images: [seo.ogImage || "/images/brand/og-cover.png"],
      ...(seo.twitterHandle ? { site: seo.twitterHandle, creator: seo.twitterHandle } : {}),
    },
    robots: seo.noindex ? { index: false, follow: false } : { index: true, follow: true },
    verification: {
      google: seo.googleVerification || undefined,
      other: seo.bingVerification ? { "msvalidate.01": seo.bingVerification } : undefined,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#082a66",
  width: "device-width",
  initialScale: 1,
};

const organisationSchema = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: "DigitalMart BD",
  url: "https://digitalmartbd.com",
  logo: "https://digitalmartbd.com/images/brand/dm-wordmark.png",
  image: "https://digitalmartbd.com/images/hero/gaming-hero.png",
  description:
    "Bangladesh's trusted destination for laptops, desktop PCs, monitors, components, gaming gear and accessories.",
  telephone: "+8801709867815",
  email: brand.supportEmail,
  priceRange: "৳৳",
  address: {
    "@type": "PostalAddress",
    streetAddress: brand.address.streetAddress,
    addressLocality: "Dhaka",
    postalCode: "1205",
    addressCountry: "BD",
  },
  paymentAccepted: "Cash on Delivery, bKash, Nagad, Rocket, Visa, Mastercard",
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Monday"],
    opens: "11:00",
    closes: "20:00",
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "DigitalMart BD",
  url: "https://digitalmartbd.com",
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: "https://digitalmartbd.com/search?q={search_term_string}" },
    "query-input": "required name=search_term_string",
  },
};

// Inline copy of the container and Featured Category geometry so the section opens at its final
// width before the stylesheet finishes loading (visible in dev, where CSS arrives after first paint).
const criticalCss = `
.container-page{box-sizing:border-box;width:100%;max-width:1320px;margin-inline:auto;padding-inline:16px}
@media (min-width:1024px){.container-page{padding-inline:24px}}
.dm-category-section{width:100%}
.dm-category-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%}
.dm-cat-tile{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;height:76px;min-width:0;padding:10px 8px;border-radius:12px;border:1px solid #e6ebf1;background:#fff;text-align:center;overflow:hidden}
@media (min-width:640px){.dm-category-tiles{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.dm-cat-tile{height:107px;padding:12px 10px}}
@media (min-width:1280px){.dm-category-tiles{grid-template-columns:repeat(8,minmax(0,1fr))}}
`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [initialCategories, initialContent] = await Promise.all([
    getCatalogCategories().catch(() => []),
    getContentState().catch(() => null),
  ]);
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${manrope.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <style dangerouslySetInnerHTML={{ __html: criticalCss }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organisationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <StoreProvider>
          <AuthProvider>
            <SiteSettingsProvider>
            <Suspense fallback={null}>
              <IdentityBridge />
              <OptimizedImagesBridge />
            </Suspense>
            <CatalogProvider initialCategories={initialCategories}>
              <FacebookPixel />
              <GoogleAnalytics />
              <ContentProvider initialState={initialContent ?? undefined}>{children}</ContentProvider>
            </CatalogProvider>
            </SiteSettingsProvider>
          </AuthProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
