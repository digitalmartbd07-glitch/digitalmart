import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Hind_Siliguri, Inter, Manrope } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/store-provider";
import { SiteSettingsProvider } from "@/components/site-settings-provider";
import { CatalogProvider } from "@/components/catalog-provider";
import { ContentProvider } from "@/components/content-provider";
import { IdentityBridge } from "@/components/identity-bridge";
import { OptimizedImagesBridge } from "@/components/optimized-images-bridge";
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

export const metadata: Metadata = {
  metadataBase: new URL("https://digitalmartbd.com"),
  title: {
    default: "DigitalMart BD — laptops, desktop PCs, components & gaming gear",
    template: "%s | DigitalMart BD",
  },
  description:
    "Shop genuine laptops, desktop PCs, monitors, PC components, gaming gear and accessories in Bangladesh. Cash on delivery, bKash and Nagad, nationwide delivery.",
  keywords: [
    "laptop price in Bangladesh",
    "gaming laptop BD",
    "desktop PC Bangladesh",
    "monitor price BD",
    "graphics card BD",
    "DigitalMart BD",
  ],
  openGraph: {
    type: "website",
    locale: "en_BD",
    siteName: "DigitalMart BD",
    title: "DigitalMart BD — Tech, Gear, More",
    description:
      "Genuine tech products with nationwide delivery, cash on delivery and 100% authentic warranty.",
    images: ["/images/hero/gaming-hero.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "DigitalMart BD — Tech, Gear, More",
    description: "Laptops, desktop PCs, components and gaming gear delivered across Bangladesh.",
    images: ["/images/hero/gaming-hero.png"],
  },
  robots: { index: true, follow: true },
};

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
  logo: "https://digitalmartbd.com/images/brand/dm-wordmark.svg",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${manrope.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organisationSchema) }}
        />
        <StoreProvider>
          <SiteSettingsProvider>
            <Suspense fallback={null}>
              <IdentityBridge />
              <OptimizedImagesBridge />
            </Suspense>
            <CatalogProvider>
              <ContentProvider>{children}</ContentProvider>
            </CatalogProvider>
          </SiteSettingsProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
