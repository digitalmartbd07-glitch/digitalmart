import { contentId, createHomeRow, seedContent, type HomeRow, type HomeRowType } from "@/lib/content";

export type LayoutRowSpec = {
  type: HomeRowType;
  /** Layout-only overrides (widths, limits, alignment). Content comes from the current rows. */
  tweak?: Record<string, unknown>;
};

export type HomeLayout = {
  id: string;
  name: string;
  tag: string;
  notes: string;
  rows: LayoutRowSpec[];
};

const SEED_ROWS = seedContent().rows;

/** Builds a fresh, staged row list for a layout, reusing the current content per row type. */
export function buildLayoutRows(layout: HomeLayout, currentRows: HomeRow[]): HomeRow[] {
  return layout.rows.map(({ type, tweak }) => {
    const source = currentRows.find((row) => row.type === type) ?? SEED_ROWS.find((row) => row.type === type);
    const next = source ? (structuredClone(source) as HomeRow) : createHomeRow(type);
    next.id = contentId("row");
    next.visible = true;
    if (next.type === "hero") {
      next.slides = next.slides.map((slide) => ({ ...slide, id: contentId("slide") }));
      next.sideCards = next.sideCards.map((card) => ({ ...card, id: contentId("side") }));
    } else if (next.type === "why") {
      next.items = next.items.map((item) => ({ ...item, id: contentId("why") }));
    } else if (next.type === "builders") {
      next.items = next.items.map((item) => ({ ...item, id: contentId("build") }));
    }
    if (tweak) {
      Object.assign(next, structuredClone(tweak));
      if (next.type === "products" || next.type === "categories" || next.type === "brands") {
        next.heading = { ...next.heading, ...(tweak.heading as object | undefined) };
      }
    }
    return next;
  });
}

const wide = { slideWidth: "1/1" as const };
const classic = { slideWidth: undefined };
const centered = { heading: { align: "center" as const } };
const left = { heading: { align: "left" as const } };
const bannerTall = { height: 300 };

export const HOME_LAYOUTS: HomeLayout[] = [
  {
    id: "classic-storefront",
    name: "Classic storefront",
    tag: "Classic",
    notes: "Hero with side cards, benefits strip, categories, two product rows, builders and brands.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "builders" },
      { type: "brands" },
    ],
  },
  {
    id: "full-hero-minimal",
    name: "Full-width hero, minimal",
    tag: "Minimal",
    notes: "Full-width slider, one product row and a brands strip. Airy and low-noise.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "products", tweak: { mode: "latest", limit: 8, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "marketplace-grid",
    name: "Marketplace grid",
    tag: "Marketplace",
    notes: "Category tiles straight after the hero, then three dense product grids.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 12, ...left } },
      { type: "products", tweak: { mode: "new", limit: 12, ...left } },
      { type: "products", tweak: { mode: "custom", limit: 12, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "editorial-campaign",
    name: "Editorial campaign",
    tag: "Editorial",
    notes: "Full-width hero, tall campaign banner, then category and product storytelling.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: bannerTall },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...centered } },
      { type: "why" },
      { type: "brands" },
    ],
  },
  {
    id: "builder-spotlight",
    name: "Builder spotlight",
    tag: "Builders",
    notes: "Puts custom PC build cards right under the hero with a follow-up product grid.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "builders" },
      { type: "why" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "mega-catalogue",
    name: "Mega catalogue",
    tag: "Marketplace",
    notes: "Long homepage: hero, benefits, categories, four stock-driven product rows, builders and brands.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 12, ...left } },
      { type: "products", tweak: { mode: "upcoming", limit: 12, ...left } },
      { type: "products", tweak: { mode: "preorder", limit: 12, ...left } },
      { type: "products", tweak: { mode: "out-of-stock", limit: 12, ...left } },
      { type: "builders" },
      { type: "brands" },
    ],
  },
  {
    id: "campaign-first",
    name: "Campaign first",
    tag: "Campaign",
    notes: "Hero plus a tall promo banner, one product row and brands — built for a single sale push.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: bannerTall },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "benefits-upfront",
    name: "Benefits upfront",
    tag: "Trust",
    notes: "Why-shop-with-us strip immediately after the hero, then categories, products and builders.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "builders" },
    ],
  },
  {
    id: "categories-centred",
    name: "Centred categories",
    tag: "Minimal",
    notes: "Centred category and product headings for a calm, symmetric homepage.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories", tweak: centered },
      { type: "products", tweak: { mode: "latest", limit: 8, ...centered } },
      { type: "brands", tweak: centered },
    ],
  },
  {
    id: "two-product-rails",
    name: "Two product rails",
    tag: "Compact",
    notes: "Classic hero, then just two product rows (new and upcoming) and brands.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "products", tweak: { mode: "upcoming", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "brand-wall",
    name: "Brand wall",
    tag: "Trust",
    notes: "Full-width hero, categories, products and a brands wall for authorised-store trust.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "hero-categories-only",
    name: "Hero + categories",
    tag: "Minimal",
    notes: "The lightest layout: full-width hero and category tiles only.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "categories", tweak: centered },
    ],
  },
  {
    id: "deals-then-new",
    name: "Deals then new",
    tag: "Campaign",
    notes: "Hero, benefits, categories, newest stock, then a second row of fresh arrivals.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "builder-marketplace",
    name: "Builder marketplace",
    tag: "Builders",
    notes: "Builders sit between two product grids so both ready-made and custom PCs get shelf space.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "builders" },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "wide-hero-two-rails",
    name: "Wide hero, two rails",
    tag: "Classic",
    notes: "Full-width slider plus two product rails and a benefits strip at the end.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "custom", limit: 10, ...left } },
      { type: "why" },
      { type: "brands" },
    ],
  },
  {
    id: "banner-between-rails",
    name: "Banner between rails",
    tag: "Editorial",
    notes: "A full-width promo banner separates two product rails.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "banner" },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "categories-last",
    name: "Categories last",
    tag: "Editorial",
    notes: "Products lead, categories and brands close the page after a benefits strip.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "upcoming", limit: 10, ...left } },
      { type: "why" },
      { type: "categories" },
      { type: "brands" },
    ],
  },
  {
    id: "double-banner",
    name: "Double banner",
    tag: "Campaign",
    notes: "Two campaign banners wrap a product rail — good for co-branded promotions.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "banner", tweak: { height: 180 } },
      { type: "brands" },
    ],
  },
  {
    id: "trust-and-deals",
    name: "Trust and deals",
    tag: "Trust",
    notes: "Benefits strip under the hero, then categories, newest products, builders and brands.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "builders" },
      { type: "brands" },
    ],
  },
  {
    id: "compact-storefront",
    name: "Compact storefront",
    tag: "Compact",
    notes: "Classic hero, categories, one product rail and brands — a short, focused homepage.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "why-only-lite",
    name: "Hero, benefits, products",
    tag: "Minimal",
    notes: "Full-width hero, benefits strip and one product rail. No categories or brands.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "why" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
    ],
  },
  {
    id: "gadget-showcase",
    name: "Gadget showcase",
    tag: "Gadget",
    notes: "Hero, centred categories and a large 12-item gadget grid with builders below.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories", tweak: centered },
      { type: "products", tweak: { mode: "latest", limit: 12, ...centered } },
      { type: "builders" },
      { type: "brands" },
    ],
  },
  {
    id: "stock-driven",
    name: "Stock-driven shelves",
    tag: "Marketplace",
    notes: "Rows driven by stock status: new arrivals, upcoming, pre-order and out-of-stock.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "products", tweak: { mode: "new", limit: 12, ...left } },
      { type: "products", tweak: { mode: "upcoming", limit: 12, ...left } },
      { type: "products", tweak: { mode: "preorder", limit: 12, ...left } },
      { type: "products", tweak: { mode: "out-of-stock", limit: 12, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "promo-hero-only",
    name: "Promo hero only",
    tag: "Campaign",
    notes: "A single full-width hero — ideal during a launch or festival takeover.",
    rows: [{ type: "hero", tweak: wide }],
  },
  {
    id: "home-of-builders",
    name: "Home of builders",
    tag: "Builders",
    notes: "Builders first after the hero, then one product rail and a brands strip.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "builders" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "category-led",
    name: "Category-led",
    tag: "Marketplace",
    notes: "Categories immediately under the hero drive browsing, with two product rails after.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
    ],
  },
  {
    id: "banner-led",
    name: "Banner-led",
    tag: "Editorial",
    notes: "Full-width hero followed by a tall banner and two product rails.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: bannerTall },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "benefits-bookend",
    name: "Benefits bookend",
    tag: "Trust",
    notes: "Why-shop benefits open and close the page around categories and product rails.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "why" },
      { type: "brands" },
    ],
  },
  {
    id: "double-rail-double-brand",
    name: "Rail and brand pairs",
    tag: "Classic",
    notes: "Alternating product rails and brand walls give the page rhythm.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "centred-classic",
    name: "Centred classic",
    tag: "Classic",
    notes: "Classic hero with centred headings on every section below.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories", tweak: centered },
      { type: "products", tweak: { mode: "latest", limit: 10, ...centered } },
      { type: "builders", tweak: centered },
      { type: "brands", tweak: centered },
    ],
  },
  {
    id: "campaign-stack",
    name: "Campaign stack",
    tag: "Campaign",
    notes: "Three stacked banners between product rails for multi-offer weeks.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "banner", tweak: { height: 180 } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "banner", tweak: { height: 180 } },
    ],
  },
  {
    id: "new-first",
    name: "New arrivals first",
    tag: "Marketplace",
    notes: "Newest stock leads, then categories, upcoming items and a brand wall.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "products", tweak: { mode: "new", limit: 12, ...left } },
      { type: "categories" },
      { type: "products", tweak: { mode: "upcoming", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "builder-editorial",
    name: "Builder editorial",
    tag: "Builders",
    notes: "Hero, tall banner, builders, categories and one product rail.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: bannerTall },
      { type: "builders" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
    ],
  },
  {
    id: "three-rail-retail",
    name: "Three-rail retail",
    tag: "Marketplace",
    notes: "Benefits, then three product rails with categories in the middle.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "categories" },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "products", tweak: { mode: "custom", limit: 10, ...left } },
    ],
  },
  {
    id: "banner-categories",
    name: "Banner and categories",
    tag: "Editorial",
    notes: "Hero, banner and category tiles only — no product rows.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner" },
      { type: "categories", tweak: centered },
    ],
  },
  {
    id: "preorder-spotlight",
    name: "Pre-order spotlight",
    tag: "Gadget",
    notes: "Upcoming and pre-order rows right after the hero, then latest stock and brands.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "products", tweak: { mode: "upcoming", limit: 10, ...left } },
      { type: "products", tweak: { mode: "preorder", limit: 10, ...left } },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "restock-shelves",
    name: "Restock shelves",
    tag: "Marketplace",
    notes: "Hero, categories, out-of-stock restock shelf and two live product rails.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "products", tweak: { mode: "out-of-stock", limit: 10, ...left } },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "why-and-builders",
    name: "Why and builders",
    tag: "Trust",
    notes: "Benefits and builder cards under a full-width hero, finished with products and brands.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "why" },
      { type: "builders" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "classic-plus-banner",
    name: "Classic plus banner",
    tag: "Classic",
    notes: "The classic storefront with an extra campaign banner after the builders.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "builders" },
      { type: "banner" },
      { type: "brands" },
    ],
  },
  {
    id: "brand-first",
    name: "Brands first",
    tag: "Trust",
    notes: "A brand wall sits directly under the hero, then categories and product rails.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "brands" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
    ],
  },
  {
    id: "single-hero-banner",
    name: "Hero and banner",
    tag: "Minimal",
    notes: "Just a full-width hero and a campaign banner.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: bannerTall },
    ],
  },
  {
    id: "gadget-builder-combo",
    name: "Gadget and builders",
    tag: "Gadget",
    notes: "Categories, a dense gadget grid and builders sandwich between hero and brands.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 12, ...left } },
      { type: "builders" },
      { type: "brands" },
    ],
  },
  {
    id: "editorial-triple",
    name: "Editorial triple",
    tag: "Editorial",
    notes: "Hero, three alternating product rails and a closing brand wall.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "products", tweak: { mode: "latest", limit: 8, ...left } },
      { type: "products", tweak: { mode: "new", limit: 8, ...left } },
      { type: "products", tweak: { mode: "custom", limit: 8, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "centred-showcase",
    name: "Centred showcase",
    tag: "Showcase",
    notes: "Full-width hero with centred headings across categories, products, builders and brands.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "categories", tweak: centered },
      { type: "products", tweak: { mode: "latest", limit: 10, ...centered } },
      { type: "builders", tweak: centered },
      { type: "brands", tweak: centered },
    ],
  },
  {
    id: "compact-campaign",
    name: "Compact campaign",
    tag: "Campaign",
    notes: "Hero, banner, one rail and brands — a fast seasonal page.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "banner" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "benefits-first-grid",
    name: "Benefits first grid",
    tag: "Trust",
    notes: "Benefits strip, category grid, one rail and builders.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "builders" },
    ],
  },
  {
    id: "hero-banner-builders",
    name: "Hero, banner, builders",
    tag: "Builders",
    notes: "A campaign banner leads into the builder cards and a single product rail.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: bannerTall },
      { type: "builders" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "stock-and-brands",
    name: "Stock and brands",
    tag: "Marketplace",
    notes: "Upcoming, pre-order and latest rails with a brand wall close.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "products", tweak: { mode: "upcoming", limit: 10, ...left } },
      { type: "products", tweak: { mode: "preorder", limit: 10, ...left } },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "three-strip-home",
    name: "Three-strip home",
    tag: "Compact",
    notes: "Three horizontal sections: hero, categories and a single product rail.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 12, ...left } },
    ],
  },
  {
    id: "why-rails-brands",
    name: "Why, rails, brands",
    tag: "Trust",
    notes: "Benefits strip, two product rails and a brand wall — no categories or builders.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "spotlight-two-up",
    name: "Spotlight two-up",
    tag: "Showcase",
    notes: "Full-width hero and two centred product rails — big type, few sections.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "products", tweak: { mode: "latest", limit: 8, ...centered } },
      { type: "products", tweak: { mode: "custom", limit: 8, ...centered } },
    ],
  },
  {
    id: "banner-bookend",
    name: "Banner bookends",
    tag: "Campaign",
    notes: "Campaign banners open and close the page around categories and a product rail.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "banner", tweak: { height: 180 } },
    ],
  },
  {
    id: "classic-long",
    name: "Classic long",
    tag: "Classic",
    notes: "The full classic journey with four rails and every supporting section.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "products", tweak: { mode: "upcoming", limit: 10, ...left } },
      { type: "products", tweak: { mode: "custom", limit: 10, ...left } },
      { type: "builders" },
      { type: "brands" },
    ],
  },
  {
    id: "category-carousel-feel",
    name: "Category carousel feel",
    tag: "Marketplace",
    notes: "Two category-led sections around a product rail for browse-heavy stores.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "categories", tweak: centered },
      { type: "brands" },
    ],
  },
  {
    id: "one-with-everything",
    name: "One of each",
    tag: "Showcase",
    notes: "Every row type exactly once: hero, benefits, categories, products, banner, builders, brands.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "banner" },
      { type: "builders" },
      { type: "brands" },
    ],
  },
  {
    id: "new-store-launch",
    name: "New store launch",
    tag: "Campaign",
    notes: "Hero, banner, benefits, one rail and brands — a clean first-day homepage.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: bannerTall },
      { type: "why" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "product-detail-focus",
    name: "Product-detail focus",
    tag: "Gadget",
    notes: "Large centred product blocks with minimal surrounding sections.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "products", tweak: { mode: "latest", limit: 12, ...centered } },
      { type: "products", tweak: { mode: "new", limit: 12, ...centered } },
      { type: "brands", tweak: centered },
    ],
  },
  {
    id: "builders-and-banner",
    name: "Builders and banner",
    tag: "Builders",
    notes: "Benefits, builders, a promo banner and one product rail.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "builders" },
      { type: "banner" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
    ],
  },
  {
    id: "category-grid-close",
    name: "Category grid close",
    tag: "Minimal",
    notes: "Products first, category grid as the closing browse prompt.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "categories", tweak: centered },
    ],
  },
  {
    id: "arrivals-wall",
    name: "Arrivals wall",
    tag: "Marketplace",
    notes: "A dense wall of newest arrivals split across two 12-item rails.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "products", tweak: { mode: "new", limit: 12, ...left } },
      { type: "products", tweak: { mode: "latest", limit: 12, ...left } },
      { type: "brands" },
    ],
  },
  {
    id: "flash-sale-page",
    name: "Flash sale page",
    tag: "Campaign",
    notes: "Two banners and a tight product rail for time-limited sales.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: { height: 200 } },
      { type: "products", tweak: { mode: "latest", limit: 8, ...left } },
      { type: "banner", tweak: { height: 160 } },
    ],
  },
  {
    id: "trust-long",
    name: "Trust long",
    tag: "Trust",
    notes: "Benefits open and close, with categories, two rails and builders between.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "builders" },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "why" },
      { type: "brands" },
    ],
  },
  {
    id: "hero-categories-rails",
    name: "Hero, categories, rails",
    tag: "Classic",
    notes: "A dependable three-section spine repeated with two rails.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "custom", limit: 10, ...left } },
    ],
  },
  {
    id: "showcase-banner",
    name: "Showcase banner",
    tag: "Showcase",
    notes: "Hero, tall banner, builders and a centred product rail.",
    rows: [
      { type: "hero", tweak: wide },
      { type: "banner", tweak: bannerTall },
      { type: "builders", tweak: centered },
      { type: "products", tweak: { mode: "latest", limit: 10, ...centered } },
    ],
  },
  {
    id: "everything-but-banner",
    name: "Everything but banner",
    tag: "Classic",
    notes: "Every section except the banner row — hero through brands.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "why" },
      { type: "categories" },
      { type: "products", tweak: { mode: "latest", limit: 10, ...left } },
      { type: "products", tweak: { mode: "new", limit: 10, ...left } },
      { type: "builders" },
      { type: "brands" },
    ],
  },
  {
    id: "marketplace-two-banners",
    name: "Marketplace with banners",
    tag: "Marketplace",
    notes: "Category grid, two rails and banners between each block.",
    rows: [
      { type: "hero", tweak: classic },
      { type: "categories" },
      { type: "banner", tweak: { height: 180 } },
      { type: "products", tweak: { mode: "latest", limit: 12, ...left } },
      { type: "banner", tweak: { height: 180 } },
      { type: "products", tweak: { mode: "new", limit: 12, ...left } },
      { type: "brands" },
    ],
  },
];

export const HOME_LAYOUT_COUNT = HOME_LAYOUTS.length;
