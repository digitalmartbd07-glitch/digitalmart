import { bestSellers, brands, coupons, heroSlides, newArrivals, testimonials } from "@/lib/data";
import type { HeroSlide } from "@/lib/types";

export type BannerWidth = "1/1" | "1/2" | "1/3" | "1/4" | "1/5" | "1/6" | "1/8";

export const BANNER_WIDTHS: BannerWidth[] = ["1/1", "1/2", "1/3", "1/4", "1/5", "1/6", "1/8"];

/** Width of a banner as a percentage of its container. 1/3 → 33.33%. */
export function bannerWidthPercent(width?: BannerWidth) {
  if (!width) return null;
  const denominator = Number(width.split("/")[1]);
  return denominator > 0 ? 100 / denominator : null;
}

export type HeroSlideContent = {
  id: string;
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
  cta: string;
  href: string;
  secondaryCta: string;
  secondaryHref: string;
  image: string;
  theme: "dark" | "light";
  accent: string;
  height: number;
  fit: "cover" | "contain";
  /** Banner image opacity, 0–100. Missing = 100. */
  imageOpacity?: number;
};

export type SideCard = {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  tone: "brand" | "emerald" | "amber";
  width?: BannerWidth;
};

export type BuilderItem = {
  id: string;
  title: string;
  text: string;
  mediaType: "image" | "video";
  media: string;
  poster: string;
  cta: string;
  href: string;
  tags: string[];
  /** Banner media opacity, 0–100. Missing = 100. */
  mediaOpacity?: number;
};

export type WhyIconKey =
  | "truck"
  | "shield"
  | "card"
  | "return"
  | "sparkles"
  | "package"
  | "headset"
  | "badge"
  | "cash"
  | "clock";

export type WhyAnimation = "none" | "float" | "pulse" | "bounce" | "glow";

export type WhyItem = {
  id: string;
  emoji: string;
  title: string;
  text: string;
  icon?: WhyIconKey;
  animation?: WhyAnimation;
};

export type HeadingAlign = "left" | "center" | "right";

export type HeadingStyle = {
  align?: HeadingAlign;
  /** Any hex colour; empty keeps the theme colour. */
  color?: string;
  underline?: boolean;
  /** Section title size in px. Applied exactly on every screen size. */
  fontSize?: number;
};

export const MIN_TITLE_FONT_SIZE = 16;
export const MAX_TITLE_FONT_SIZE = 200;
export const DEFAULT_TITLE_FONT_SIZE = 50;

export function clampTitleFontSize(value: number) {
  if (!Number.isFinite(value)) return DEFAULT_TITLE_FONT_SIZE;
  return Math.min(MAX_TITLE_FONT_SIZE, Math.max(MIN_TITLE_FONT_SIZE, Math.round(value)));
}

export type WhyTextStyle = {
  align?: "left" | "center";
  font?: "sans" | "display" | "bangla";
  titleSize?: "sm" | "md" | "lg" | "xl";
  eyebrowSize?: "sm" | "md" | "lg";
  heading?: HeadingStyle;
};

export const WHY_ICON_OPTIONS: { value: WhyIconKey; label: string }[] = [
  { value: "truck", label: "Delivery truck" },
  { value: "shield", label: "Shield / genuine" },
  { value: "card", label: "Payment card" },
  { value: "return", label: "Return arrow" },
  { value: "sparkles", label: "Sparkles" },
  { value: "package", label: "Package" },
  { value: "headset", label: "Support headset" },
  { value: "badge", label: "Verified badge" },
  { value: "cash", label: "Cash / COD" },
  { value: "clock", label: "Clock" },
];

export const WHY_ANIMATION_OPTIONS: { value: WhyAnimation; label: string }[] = [
  { value: "none", label: "None" },
  { value: "float", label: "Float" },
  { value: "pulse", label: "Pulse" },
  { value: "bounce", label: "Bounce" },
  { value: "glow", label: "Glow" },
];

const WHY_EMOJI_ICONS: { emoji: string; icon: WhyIconKey }[] = [
  { emoji: "🚚", icon: "truck" },
  { emoji: "🛡", icon: "shield" },
  { emoji: "💳", icon: "card" },
  { emoji: "↩", icon: "return" },
  { emoji: "🔄", icon: "return" },
  { emoji: "✨", icon: "sparkles" },
  { emoji: "📦", icon: "package" },
  { emoji: "🎧", icon: "headset" },
  { emoji: "✅", icon: "badge" },
  { emoji: "💵", icon: "cash" },
  { emoji: "💰", icon: "cash" },
  { emoji: "⏰", icon: "clock" },
];

function iconFromEmoji(emoji: string) {
  return WHY_EMOJI_ICONS.find((entry) => emoji?.includes(entry.emoji))?.icon;
}

function normalizeWhyRow(row: Extract<HomeRow, { type: "why" }>): HomeRow {
  return {
    align: "left",
    font: "display",
    titleSize: "md",
    eyebrowSize: "md",
    ...row,
    items: row.items.map((item) => ({
      ...item,
      icon: item.icon ?? iconFromEmoji(item.emoji),
      animation: item.animation ?? "float",
    })),
  };
}

export type ProductRowMode = "latest" | "custom" | "upcoming" | "preorder" | "new" | "out-of-stock";

export type CategoryDevice = "desktop" | "notebook" | "tablet" | "mobile";

export const CATEGORY_DEVICE_OPTIONS: { value: CategoryDevice; label: string }[] = [
  { value: "desktop", label: "Desktop" },
  { value: "notebook", label: "Notebook" },
  { value: "tablet", label: "Tablet" },
  { value: "mobile", label: "Mobile" },
];

/** Viewport classes used by the per-section device switches on the homepage. */
export type HomeDevice = "desktop" | "laptop" | "notebook" | "tablet" | "phone";

export const HOME_DEVICE_OPTIONS: { value: HomeDevice; label: string; hint: string }[] = [
  { value: "desktop", label: "Desktop", hint: "1536px and wider" },
  { value: "laptop", label: "Laptop", hint: "1280–1535px" },
  { value: "notebook", label: "Notebook", hint: "1024–1279px" },
  { value: "tablet", label: "Tablet", hint: "768–1023px" },
  { value: "phone", label: "Phone", hint: "Under 768px" },
];

/** Class list that hides a section on the devices it was switched off for. */
export function rowDeviceOffClasses(devices?: Partial<Record<HomeDevice, boolean>>) {
  if (!devices) return "";
  return HOME_DEVICE_OPTIONS.filter((option) => devices[option.value] === false)
    .map((option) => `dm-off-${option.value}`)
    .join(" ");
}

export type HomeRow = {
  id: string;
  visible: boolean;
  /** Missing key = shown. False hides the whole section on that viewport class. */
  devices?: Partial<Record<HomeDevice, boolean>>;
} & (
  | { type: "hero"; slides: HeroSlideContent[]; sideCards: SideCard[]; slideWidth?: BannerWidth }
  | ({ type: "why"; eyebrow: string; title: string; items: WhyItem[] } & WhyTextStyle)
  | {
      type: "categories";
      eyebrow: string;
      title: string;
      description: string;
      categorySlugs: string[];
      /** Slugs listed here only show on the chosen viewports; unlisted slugs show everywhere. */
      categoryDevices?: Record<string, CategoryDevice[]>;
      heading?: HeadingStyle;
    }
  | {
      type: "products";
      eyebrow: string;
      title: string;
      description: string;
      mode: ProductRowMode;
      productIds: string[];
      limit: number;
      href: string;
      linkLabel: string;
      heading?: HeadingStyle;
    }
  | {
      type: "banner";
      image: string;
      link: string;
      eyebrow: string;
      caption: string;
      height: number;
      fit: "cover" | "contain";
      /** Banner image opacity, 0–100. Missing = 100. */
      imageOpacity?: number;
    }
  | {
      type: "promo";
      /** Full-width image banner or half image + half product info. */
      layout: "full" | "split";
      eyebrow: string;
      title: string;
      description: string;
      cta: string;
      href: string;
      /** Uploaded image. Empty = the selected product's photo is used. */
      image: string;
      /** Full-banner height in px. */
      height: number;
      /** Banner image opacity, 0–100. Missing = 100. */
      imageOpacity?: number;
      /** Product featured in the split layout; empty keeps the text-only panel. */
      productId: string;
      /** Headline size in px, 50 minimum. */
      fontSize: number;
      theme: "dark" | "light";
    }
  | {
      type: "slider";
      eyebrow: string;
      title: string;
      description: string;
      /** Category feeds the slider automatically, or pick products one by one. */
      source: "category" | "custom";
      categorySlug: string;
      productIds: string[];
      limit: number;
      href: string;
      linkLabel: string;
      heading?: HeadingStyle;
    }
  | {
      type: "builders";
      eyebrow: string;
      title: string;
      description: string;
      items: BuilderItem[];
      heading?: HeadingStyle;
    }
  | {
      type: "brands";
      eyebrow: string;
      title: string;
      description: string;
      brandSlugs: string[];
      heading?: HeadingStyle;
    }
);

export type HomeRowType = HomeRow["type"];

export const ROW_TYPE_LABELS: Record<HomeRowType, string> = {
  hero: "Hero slide banners",
  why: "Why choose us",
  categories: "Featured categories",
  products: "Product section",
  banner: "Image banner",
  promo: "Banner + product feature",
  slider: "Product slider",
  builders: "Custom builders",
  brands: "Brand strip",
};

export const PRODUCT_MODE_LABELS: Record<ProductRowMode, string> = {
  latest: "Latest",
  custom: "Custom selection",
  upcoming: "Up-coming",
  preorder: "Pre Order",
  "new": "New",
  "out-of-stock": "Stock-out",
};

export type SitePage = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  published: boolean;
  updatedAt: string;
  /** Built-in storefront route this page renders, e.g. "/about". Custom pages omit it. */
  route?: string;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  cover: string;
  author: string;
  tags: string[];
  published: boolean;
  date: string;
};

export type FaqItem = {
  id: string;
  category: string;
  question: string;
  answer: string;
  published: boolean;
};

export type Offer = {
  id: string;
  title: string;
  code: string;
  description: string;
  /** Rich text written in the admin editor; preferred over `description` when set. */
  descriptionHtml?: string;
  kind: "percent" | "flat" | "shipping" | "gift";
  value: number;
  minSpend: number;
  /** First day the offer is live (YYYY-MM-DD). Empty = no start gate. */
  startsAt?: string;
  expires: string;
  href: string;
  bannerImage?: string;
  bannerVideo?: string;
  /** Banner box width on the offers page. Empty = 1/3. */
  width?: BannerWidth;
  active: boolean;
};

export type OfferStatus = "running" | "scheduled" | "expired" | "inactive";

/** Effective storefront state from the active switch plus the date window. */
export function offerStatus(offer: Offer, today = new Date()): OfferStatus {
  if (!offer.active) return "inactive";
  const ymd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  if (offer.startsAt && offer.startsAt > ymd) return "scheduled";
  if (offer.expires && offer.expires < ymd) return "expired";
  return "running";
}

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  image: string;
  bio: string;
  email: string;
  linkedin: string;
  order: number;
};

export type CommentStatus = "pending" | "approved" | "spam" | "rejected";

export type CommentItem = {
  id: string;
  author: string;
  email: string;
  body: string;
  target: string;
  date: string;
  status: CommentStatus;
};

export type ProductReview = {
  id: string;
  productSlug: string;
  productName: string;
  author: string;
  /** Captured when a signed-in customer submits the form; used for email updates. */
  email?: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  status: CommentStatus;
};

export type CustomerQuestion = {
  id: string;
  productSlug: string;
  productName: string;
  author: string;
  /** Captured when a signed-in customer submits the form; used for email updates. */
  email?: string;
  question: string;
  date: string;
  answer: string;
  answered: boolean;
  /** Admin approval gate; absent means approved (older data). */
  approved?: boolean;
};

export type ContentState = {
  rows: HomeRow[];
  pages: SitePage[];
  posts: BlogPost[];
  faqs: FaqItem[];
  offers: Offer[];
  team: TeamMember[];
  comments: CommentItem[];
  reviews: ProductReview[];
  questions: CustomerQuestion[];
  /** One-time content migrations already applied to this store's data. */
  migrations?: string[];
};

export const CONTENT_STORAGE_KEY = "dm_content_v1";

export const contentId = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export function createHomeRow(type: HomeRowType): HomeRow {
  const id = contentId("row");
  switch (type) {
    case "hero":
      return { id, visible: true, type, slides: [], sideCards: [] };
    case "why":
      return {
        id,
        visible: true,
        type,
        eyebrow: "Why choose us",
        title: "Why shop with us",
        items: [],
        align: "left",
        font: "display",
        titleSize: "md",
        eyebrowSize: "md",
        heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
      };
    case "categories":
      return {
        id,
        visible: true,
        type,
        eyebrow: "Browse",
        title: "Featured categories",
        description: "",
        categorySlugs: [],
        categoryDevices: {},
        heading: { align: "center", fontSize: DEFAULT_TITLE_FONT_SIZE },
      };
    case "products":
      return {
        id,
        visible: true,
        type,
        eyebrow: "Handpicked",
        title: "Featured products",
        description: "",
        mode: "latest",
        productIds: [],
        limit: 10,
        href: "/products",
        linkLabel: "View all",
        heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
      };
    case "banner":
      return { id, visible: true, type, image: "", link: "/products", eyebrow: "", caption: "", height: 220, fit: "cover", imageOpacity: 100 };
    case "promo":
      return {
        id,
        visible: true,
        type,
        layout: "full",
        eyebrow: "Featured",
        title: "This week's headline offer",
        description: "",
        cta: "Shop now",
        href: "/products",
        image: "",
        height: 360,
        imageOpacity: 100,
        productId: "",
        fontSize: 52,
        theme: "dark",
      };
    case "slider":
      return {
        id,
        visible: true,
        type,
        eyebrow: "Handpicked",
        title: "Trending now",
        description: "",
        source: "category",
        categorySlug: "",
        productIds: [],
        limit: 10,
        href: "/products",
        linkLabel: "View all",
        heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
      };
    case "builders":
      return {
        id,
        visible: true,
        type,
        eyebrow: "Custom builds",
        title: "Built for the way you work and play",
        description: "",
        items: [],
        heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
      };
    case "brands":
      return {
        id,
        visible: true,
        type,
        eyebrow: "Authorised brands",
        title: "Shop trusted brands",
        description: "",
        brandSlugs: [],
        heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
      };
  }
}

const slideFromSeed = (slide: HeroSlide): HeroSlideContent => ({
  id: slide.id,
  eyebrow: slide.eyebrow,
  title: slide.title,
  highlight: slide.highlight,
  description: slide.description,
  cta: slide.cta,
  href: slide.href,
  secondaryCta: slide.secondaryCta,
  secondaryHref: slide.secondaryHref,
  image: slide.image,
  theme: slide.theme,
  accent: slide.accent,
  height: 430,
  fit: "cover",
});

export function seedContent(): ContentState {
  const heroRow: HomeRow = {
    id: "row-hero",
    visible: true,
    type: "hero",
    slides: heroSlides.map(slideFromSeed),
    sideCards: [
      {
        id: "side-deals",
        eyebrow: "Today only",
        title: "Deals of the day",
        text: "Up to 25% off selected tech",
        cta: "Shop offers",
        href: "/products?deal=1",
        tone: "brand",
      },
      {
        id: "side-delivery",
        eyebrow: "Nationwide",
        title: "Delivery in all 64 districts",
        text: "Fast courier support with cash on delivery",
        cta: "See delivery options",
        href: "/faq",
        tone: "emerald",
      },
      {
        id: "side-warranty",
        eyebrow: "Peace of mind",
        title: "Official warranty",
        text: "100% genuine products with local warranty",
        cta: "Warranty policy",
        href: "/warranty-policy",
        tone: "amber",
      },
    ],
  };

  const whyRow: HomeRow = {
    id: "row-why",
    visible: true,
    type: "why",
    eyebrow: "Why DigitalMart BD",
    title: "Built for buyers who check the details",
    align: "left",
    heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
    font: "display",
    titleSize: "md",
    eyebrowSize: "md",
    items: [
      {
        id: "why-1",
        emoji: "🚚",
        icon: "truck",
        animation: "float",
        title: "Nationwide delivery",
        text: "All 64 districts, 24–48h inside Dhaka",
      },
      {
        id: "why-2",
        emoji: "🛡️",
        icon: "shield",
        animation: "pulse",
        title: "100% genuine",
        text: "Authorised channel, official warranty",
      },
      {
        id: "why-3",
        emoji: "💳",
        icon: "card",
        animation: "glow",
        title: "COD & mobile pay",
        text: "bKash · Nagad · Rocket · cards",
      },
      {
        id: "why-4",
        emoji: "↩️",
        icon: "return",
        animation: "bounce",
        title: "Easy returns",
        text: "7-day return window on eligible items",
      },
    ],
  };

  const latestRow: HomeRow = {
    id: "row-latest",
    visible: true,
    type: "products",
    eyebrow: "Just landed",
    title: "Latest products",
    description: "Fresh stock from the brands you trust.",
    mode: "latest",
    productIds: newArrivals.slice(0, 10).map((product) => product.id),
    limit: 10,
    href: "/products?sort=newest",
    linkLabel: "View all",
    heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
  };

  const categoriesRow: HomeRow = {
    id: "row-categories",
    visible: true,
    type: "categories",
    eyebrow: "Featured Category",
    title: "Featured Category",
    description: "Get Your Desired Product from Featured Category!",
    categorySlugs: [],
    heading: { align: "center", fontSize: DEFAULT_TITLE_FONT_SIZE },
  };

  const dealBanner: HomeRow = {
    id: "row-banner-deal",
    visible: true,
    type: "banner",
    image: "/images/hero/desktop-hero.png",
    link: "/category/desktop-pcs",
    eyebrow: "Custom builds",
    caption: "Hand-assembled, stress-tested desktop PCs with a 2-year shop warranty.",
    height: 230,
    fit: "cover",
  };

  const buildersRow: HomeRow = {
    id: "row-builders",
    visible: true,
    type: "builders",
    eyebrow: "Custom builders",
    title: "Built for the way you work and play",
    description: "Pick a starting point, tell us the budget and our team assembles, stress-tests and delivers it ready to run.",
    heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
    items: [
      {
        id: "builder-gaming",
        title: "Gaming rigs",
        text: "RTX-powered builds tuned for high refresh rates and quiet thermals.",
        mediaType: "image",
        media: "/images/hero/gaming-hero.png",
        poster: "",
        cta: "Start your build",
        href: "/builder",
        tags: ["RTX 40 series", "Stress tested"],
      },
      {
        id: "builder-workstation",
        title: "Creator workstations",
        text: "Render, edit and compile without waiting — balanced CPU, GPU and fast storage.",
        mediaType: "image",
        media: "/images/hero/desktop-hero.png",
        poster: "",
        cta: "Plan a workstation",
        href: "/builder",
        tags: ["Up to 128 GB RAM", "2-year warranty"],
      },
      {
        id: "builder-office",
        title: "Home & office PCs",
        text: "Reliable everyday machines with clean cable management and genuine software.",
        mediaType: "image",
        media: "/images/hero/laptop-hero.png",
        poster: "",
        cta: "Build for work",
        href: "/builder",
        tags: ["Business ready", "On-site setup"],
      },
    ],
  };

  const bestRow: HomeRow = {
    id: "row-best",
    visible: true,
    type: "products",
    eyebrow: "Customer favourites",
    title: "Best selling products",
    description: "The products our customers keep coming back for.",
    mode: "custom",
    productIds: bestSellers.slice(0, 10).map((product) => product.id),
    limit: 10,
    href: "/products?sort=popular",
    linkLabel: "View all",
    heading: { align: "left", fontSize: DEFAULT_TITLE_FONT_SIZE },
  };

  const brandsRow: HomeRow = {
    id: "row-brands",
    visible: true,
    type: "brands",
    eyebrow: "Authorised brands",
    title: "Shop trusted brands",
    description: "We stock official channel products with valid warranty — no grey imports.",
    brandSlugs: brands.slice(0, 12).map((brand) => brand.slug),
  };

  return {
    rows: [heroRow, whyRow, categoriesRow, latestRow, buildersRow, dealBanner, bestRow, brandsRow],
    pages: [
      {
        id: "page-about",
        route: "/about",
        title: "আমাদের সম্পর্কে",
        slug: "about",
        excerpt:
          "ঢাকাভিত্তিক প্রযুক্তি রিটেইলার — অরিজিনাল ল্যাপটপ, ডেস্কটপ, মনিটর, কম্পোনেন্ট ও গেমিং গিয়ার, সারাদেশে ডেলিভারি এবং নিজস্ব ওয়ারেন্টি সাপোর্টসহ।",
        contentHtml: `<p>ডিজিটালমার্ট বিডি ২০১৭ সালে নিউ এলিফ্যান্ট রোডের একটি ছোট সার্ভিস কাউন্টার হিসেবে যাত্রা শুরু করে। আজ আমরা ঢাকাভিত্তিক একটি পূর্ণাঙ্গ প্রযুক্তি রিটেইলার — শিক্ষার্থী, ফ্রিল্যান্সার, স্টার্টআপ ও কর্পোরেট আইটি টিমের জন্য ল্যাপটপ, ডেস্কটপ, মনিটর, কম্পোনেন্ট, গেমিং গিয়ার ও অ্যাকসেসরিজ সরবরাহ করি।</p><p>আমরা মনে করি, ইনভয়েস দেওয়ার পরেই আসল দায়িত্ব শুরু। তাই শোরুম আর সার্ভিস ডেস্ক একই জায়গায় রেখেছি, যাতে বিক্রির পরেও যেকোনো সমস্যায় সরাসরি সহায়তা পাওয়া যায়।</p><h3>আমাদের চার প্রতিশ্রুতি</h3><ul><li><strong>শুধু অরিজিনাল পণ্য:</strong> প্রতিটি পণ্য অনুমোদিত ডিস্ট্রিবিউটর থেকে সংগ্রহ করা হয়, অফিসিয়াল ওয়ারেন্টি কাগজসহ। রিফার্বিশড পণ্য নতুন হিসেবে বিক্রি করা হয় না।</li><li><strong>বিক্রির আগে সঠিক পরামর্শ:</strong> বাজেট বুঝে সিপিইউ, মাদারবোর্ড, র‍্যাম ও পিএসইউ মিলিয়ে দেওয়া হয়, যেন অপ্রয়োজনীয় পার্টসে বাড়তি খরচ না হয়।</li><li><strong>সেবা যা উত্তর দেয়:</strong> ওয়ারেন্টি ক্লেইম আমাদের নিজস্ব সার্ভিস ডেস্কে প্রসেস হয়; রিসেলার আর ব্র্যান্ডের মধ্যে আপনাকে দৌড়াতে হয় না।</li><li><strong>স্বচ্ছ ডেলিভারি চার্জ:</strong> ঢাকা ও ঢাকার বাইরে নির্দিষ্ট চার্জ, সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা।</li></ul><h3>আমাদের পথচলা</h3><ul><li><strong>২০১৭:</strong> দুই জনের একটি রিপেয়ার ও আপগ্রেড কাউন্টার দিয়ে শুরু।</li><li><strong>২০২০:</strong> অনলাইন স্টোর চালু — ঢাকার বাইরে থেকেও কম্পোনেন্ট অর্ডার ও হোম ডেলিভারি।</li><li><strong>২০২৩:</strong> ASUS, Lenovo, HP, Samsung ও Razer-এর অনুমোদিত ডিস্ট্রিবিউশন এবং অফিসিয়াল ওয়ারেন্টি সাপোর্ট।</li><li><strong>২০২৬:</strong> ঢাকার ফুলফিলমেন্ট হাব থেকে সব ৬৪ জেলায় ডেলিভারি; গেমিং বিল্ড ও কর্পোরেট অর্ডারের জন্য আলাদা টিম।</li></ul><h3>শোরুম ও যোগাযোগ</h3><p>কম্পিউটার সিটি সেন্টার (মাল্টিপ্ল্যান), লেভেল ৩, নিউ এলিফ্যান্ট রোড, ঢাকা-১২০৫। শোরুম খোলা বুধবার থেকে সোমবার, সকাল ১১টা–রাত ৮টা; মঙ্গলবার বন্ধ।</p><p>স্টক, দাম বা কাস্টম বিল্ড নিয়ে জানতে <a href="/contact">যোগাযোগের পেজ</a> থেকে মেসেজ করুন অথবা সরাসরি শোরুমে আসুন।</p>`,
        published: true,
        updatedAt: "2026-11-11",
      },
      {
        id: "page-contact",
        route: "/contact",
        title: "যোগাযোগ করুন",
        slug: "contact",
        excerpt:
          "স্টক, চলমান অর্ডার, ওয়ারেন্টি সার্ভিস বা কাস্টম পিসি বিল্ড নিয়ে আমাদের ঢাকা টিমের সাথে যোগাযোগ করুন।",
        contentHtml: `<p>স্টক আছে কি না, অর্ডারের অবস্থা, ওয়ারেন্টি ক্লেইম বা কাস্টম পিসি কনফিগারেশন — যেকোনো প্রশ্নে আমাদের টিম সহায়তা করে। নিচের ফর্মে মেসেজ দিন, অথবা সরাসরি কল বা হোয়াটসঅ্যাপ করুন।</p><h3>দ্রুত যোগাযোগ</h3><ul><li><strong>হটলাইন:</strong> বুধ–সোম, সকাল ১১টা–রাত ৮টা (মঙ্গলবার বন্ধ)।</li><li><strong>হোয়াটসঅ্যাপ:</strong> স্টকের ছবি, দাম ও অর্ডার আপডেট।</li><li><strong>ইমেইল:</strong> এক কার্যদিবসের মধ্যে উত্তর।</li><li><strong>শোরুম:</strong> কম্পিউটার সিটি সেন্টার (মাল্টিপ্ল্যান), লেভেল ৩, নিউ এলিফ্যান্ট রোড, ঢাকা।</li></ul>`,
        published: true,
        updatedAt: "2026-11-11",
      },
      {
        id: "page-faq",
        route: "/faq",
        title: "সাধারণ জিজ্ঞাসা ও ডেলিভারি তথ্য",
        slug: "faq",
        excerpt:
          "অর্ডার, ডেলিভারি চার্জ, পেমেন্ট, ওয়ারেন্টি ও রিটার্ন নিয়ে সবচেয়ে বেশি জিজ্ঞাসিত প্রশ্নের উত্তর এক জায়গায়।",
        contentHtml: `<p>নিচে অর্ডার, ডেলিভারি, পেমেন্ট, ওয়ারেন্টি ও রিটার্ন নিয়ে সবচেয়ে বেশি জিজ্ঞাসিত প্রশ্নগুলোর উত্তর দেওয়া আছে। উত্তর না পেলে আমাদের সাথে যোগাযোগ করুন — টিম এক ফোনকল দূরত্বে।</p><h3>ডেলিভারি চার্জ</h3><ul><li>ঢাকার ভিতরে: ৮০ টাকা · ২৪–৪৮ ঘণ্টা</li><li>ঢাকার বাইরে: ১২০ টাকা · ২–৪ দিন</li><li>ঢাকায় সেম-ডে: ২৫০ টাকা</li><li>৫,০০০ টাকার বেশি অর্ডারে FREESHIP কুপন দিয়ে ডেলিভারি ফ্রি</li></ul>`,
        published: true,
        updatedAt: "2026-11-11",
      },
      {
        id: "page-privacy",
        route: "/privacy-policy",
        title: "প্রাইভেসি পলিসি",
        slug: "privacy-policy",
        excerpt: "আপনার ব্যক্তিগত তথ্য আমরা কী সংগ্রহ করি, কেন ব্যবহার করি এবং কীভাবে সুরক্ষিত রাখি।",
        contentHtml: `<h2>আমরা কী তথ্য সংগ্রহ করি</h2><p>অর্ডার প্রসেস ও সাপোর্টের জন্য প্রয়োজনীয় তথ্যই সংগ্রহ করি — নাম, মোবাইল নম্বর, ইমেইল, ডেলিভারি ঠিকানা ও অর্ডার ইতিহাস। সাইট ব্রাউজের সময় ব্রাউজার ও ডিভাইসের ধরন, ভিজিট করা পেজের মতো প্রযুক্তিগত তথ্য নিরাপত্তা ও পারফরম্যান্স মনিটরিংয়ের জন্য সংরক্ষিত হতে পারে।</p><h2>তথ্য কীভাবে ব্যবহার করি</h2><ul><li>অর্ডার প্রসেস, প্যাকিং ও ডেলিভারি সম্পন্ন করতে।</li><li>পেমেন্ট যাচাই ও ইনভয়েস ইস্যু করতে।</li><li>অর্ডার, ডেলিভারি বা ওয়ারেন্টি নিয়ে যোগাযোগ করতে।</li><li>যোগাযোগ ফর্মে পাঠানো প্রশ্নের উত্তর দিতে।</li><li>ক্যাটালগ, সার্চ ও সাইটের পারফরম্যান্স উন্নত করতে।</li><li>আইনি, কর ও হিসাবরক্ষণের বাধ্যবাধকতা পূরণ করতে।</li></ul><h2>পেমেন্ট তথ্য</h2><p>আমরা কার্ড নম্বর, CVV বা মোবাইল ওয়ালেটের পিন সংরক্ষণ করি না। bKash, Nagad ও Rocket-এ পেমেন্ট সরাসরি হয়; শুধু যাচাইয়ের জন্য ট্রানজ্যাকশন আইডি রাখা হয়। ক্যাশ অন ডেলিভারিতে অর্ডার মূল্য ছাড়া কোনো আর্থিক তথ্য সংগ্রহ করা হয় না।</p><h2>কুকিজ ও লোকাল স্টোরেজ</h2><p>আপনার কার্ট, উইশলিস্ট, তুলনা তালিকা ও অর্ডার ব্রাউজারের লোকাল স্টোরেজে রাখা হয়, যাতে পেজ রিফ্রেশেও তথ্য থাকে। এই ডেটা আপনার ডিভাইসেই থাকে এবং ব্রাউজার সেটিংস থেকে যেকোনো সময় মুছে ফেলা যায়। আমরা শুধু প্রয়োজনীয় কুকি ব্যবহার করি; তৃতীয় পক্ষের বিজ্ঞাপন ট্র্যাকার নেই।</p><h2>তৃতীয় পক্ষের সাথে শেয়ার</h2><p>পার্সেল পৌঁছে দিতে ডেলিভারি পার্টনার এবং পেমেন্ট যাচাইয়ে পেমেন্ট প্রোভাইডারের সাথে ন্যূনতম তথ্য শেয়ার করা হয়। আমরা আপনার ব্যক্তিগত তথ্য বিক্রি, ভাড়া বা বিনিময় করি না। আইন, আদালতের আদেশ বা সরকারি কর্তৃপক্ষের বৈধ অনুরোধে তথ্য প্রকাশ করা হতে পারে।</p><h2>তথ্য সংরক্ষণ</h2><p>বাংলাদেশের কর ও ভোক্তা সুরক্ষা নিয়ম অনুযায়ী যতদিন প্রয়োজন, ততদিন অর্ডার রেকর্ড ও ইনভয়েস সংরক্ষণ করা হয়। যোগাযোগের বার্তা সংশ্লিষ্ট সমস্যা নিষ্পত্তির পর পর্যন্ত রাখা হয়, যদি না তা কোনো অর্ডার বা ওয়ারেন্টির সাথে সম্পর্কিত হয়।</p><h2>আপনার অধিকার</h2><ul><li>আপনার সম্পর্কে সংরক্ষিত তথ্য দেখার অনুরোধ করতে পারেন।</li><li>ভুল নাম বা পুরোনো ঠিকানার মতো তথ্য সংশোধন করাতে পারেন।</li><li>আইনি বাধ্যবাধকতা না থাকলে যোগাযোগের তথ্য মুছে ফেলার অনুরোধ করতে পারেন।</li><li>অপ্রয়োজনীয় যোগাযোগে সম্মতি যেকোনো সময় প্রত্যাহার করতে পারেন।</li></ul><h2>নিরাপত্তা</h2><p>সাইটটি HTTPS-এ চলে এবং অর্ডার ডেটায় শুধু প্রয়োজনীয় কর্মীর অ্যাক্সেস থাকে। কোনো অনলাইন সিস্টেম শতভাগ নিরাপদ নয়, তবে স্টোর বড় হওয়ার সাথে সাথে আমরা নিয়মিত নিরাপত্তা পর্যালোচনা করি।</p><h2>পলিসি পরিবর্তন</h2><p>সেবা বা আইনি বাধ্যবাধকতা বদলালে এই পলিসি হালনাগাদ হতে পারে। গুরুত্বপূর্ণ পরিবর্তন উপরে দেখানো তারিখে প্রতিফলিত হবে।</p><h2>যোগাযোগ</h2><p>প্রাইভেসি সংক্রান্ত প্রশ্ন বা তথ্য সংক্রান্ত অনুরোধের জন্য <a href="/contact">যোগাযোগ পেজ</a> ব্যবহার করুন।</p>`,
        published: true,
        updatedAt: "2026-11-11",
      },
      {
        id: "page-return",
        route: "/return-policy",
        title: "রিটার্ন ও রিফান্ড পলিসি",
        slug: "return-policy",
        excerpt: "রিটার্ন, এক্সচেঞ্জ ও রিফান্ডের স্পষ্ট নিয়ম — কোনো লুকানো শর্ত নেই।",
        contentHtml: `<h2>রিটার্নের সময়সীমা</h2><p>অরিজিনাল প্যাকেজিংসহ অব্যবহৃত পণ্য ডেলিভারির ৭ দিনের মধ্যে ফেরত দেওয়া যাবে। নষ্ট, ত্রুটিপূর্ণ বা ভুল পণ্য পেলে ৪৮ ঘণ্টার মধ্যে জানাতে হবে, যাতে কুরিয়ার রেকর্ড তাজা থাকতে থাকেই সমস্যা যাচাই করা যায়।</p><h2>রিটার্নের শর্ত</h2><ul><li>পণ্যটি অব্যবহৃত এবং ডেলিভারির সময়ের অবস্থায় আছে।</li><li>অরিজিনাল প্যাকেজিং, ম্যানুয়াল, কেবল, উপহার ও ওয়ারেন্টি কার্ড সবই আছে।</li><li>ইনভয়েস বা অর্ডার আইডি দেখানো যাবে।</li><li>প্রযোজ্য ক্ষেত্রে পণ্যের সিরিয়াল নম্বর ইনভয়েসের সাথে মিলে যায়।</li><li>শারীরিক ক্ষতি, তরল, ভোল্টেজ সমস্যা বা অননুমোদিত মেরামতের কারণে ত্রুটি হয়নি।</li></ul><h2>যেসব পণ্য ফেরত নেওয়া হয় না</h2><p>স্বাস্থ্যবিধি, লাইসেন্স ও অ্যাসেম্বলির কারণে নিম্নলিখিত পণ্য ত্রুটিপূর্ণ না হলে ফেরত নেওয়া হয় না:</p><ul><li>খোলা সফটওয়্যার, অপারেটিং সিস্টেম লাইসেন্স ও ডিজিটাল সাবস্ক্রিপশন কোড।</li><li>চালু বা খোলা স্মার্টওয়াচ, ইয়ারবাড ও অন্যান্য পরিধানযোগ্য ডিভাইস।</li><li>আপনার স্পেসিফিকেশনে বানানো কাস্টম ডেস্কটপ পিসি।</li><li>সিল ভাঙা, অ্যাকসেসরিজ অনুপস্থিত বা সিরিয়াল লেবেল নষ্ট পণ্য।</li><li>খোলা প্রিন্টার কালি, টোনার ও থার্মাল পেস্টের মতো কনজিউমেবল।</li></ul><h2>রিটার্ন শুরু করবেন যেভাবে</h2><p>অর্ডার আইডি, সমস্যার বিবরণ এবং পরিষ্কার ছবি বা সংক্ষিপ্ত আনবক্সিং ভিডিও দিয়ে আমাদের জানান। টিম সাধারণত এক কার্যদিবসের মধ্যে অনুরোধ পর্যালোচনা করে রিটার্নের নির্দেশনা দেয়। ঢাকার ভিতরে পিকআপের ব্যবস্থা হয়; ঢাকার বাইরে কুরিয়ারে পাঠাতে হতে পারে — আমাদের ত্রুটি প্রমাণিত হলে রিটার্ন কুরিয়ার খরচ ফেরত দেওয়া হয়।</p><h2>রিফান্ডের অপশন</h2><p>ফেরত পাওয়া পণ্য পরীক্ষার পর আপনি রিফান্ড, রিপ্লেসমেন্ট বা স্টোর ক্রেডিট বেছে নিতে পারেন।</p><ul><li>ক্যাশ অন ডেলিভারি অর্ডারের টাকা ক্রেতার নামে bKash, Nagad বা Rocket-এ ফেরত দেওয়া হয়।</li><li>অ্যাডভান্স পেমেন্ট সম্ভব হলে একই চ্যানেলে ফেরত দেওয়া হয়।</li><li>পরীক্ষার পর ৩–৭ কার্যদিবসের মধ্যে রিফান্ড প্রসেস হয়।</li><li>আমাদের ত্রুটি, ক্ষতি বা ভুল পণ্য পাঠানোর ক্ষেত্রেই ডেলিভারি চার্জ ফেরত দেওয়া হয়।</li></ul><h2>এক্সচেঞ্জ</h2><p>ভুল মডেল বা স্পেসিফিকেশন বেছে নিলে ৭ দিনের মধ্যে এক্সচেঞ্জ করা যায়, শর্ত হলো পণ্য খোলা নয় এবং নতুন পণ্য স্টকে আছে। দামের পার্থক্য পরিশোধ বা ফেরত দেওয়া হবে।</p><h2>ওয়ারেন্টি আলাদা</h2><p>রিটার্ন শুধু কেনার শুরুর সময়সীমার জন্য। এই সময়ের পর দেখা দেওয়া ত্রুটি ওয়ারেন্টি পলিসি অনুযায়ী ক্লেইম হিসেবে প্রসেস হয় — নির্মাতার শর্ত অনুযায়ী ফ্রি মেরামত বা রিপ্লেসমেন্টসহ।</p><h2>রিটার্নের যোগাযোগ</h2><p>রিটার্ন অনুরোধ আমাদের কম্পিউটার সিটি সেন্টার সার্ভিস ডেস্কে প্রসেস হয়। প্রতিটি ক্লেইমের জন্য ইনভয়েস সাথে রাখুন।</p>`,
        published: true,
        updatedAt: "2026-11-11",
      },
      {
        id: "page-terms",
        route: "/terms",
        title: "শর্তাবলি",
        slug: "terms",
        excerpt: "ডিজিটালমার্ট বিডি থেকে ব্রাউজ, অর্ডার ও ডেলিভারিতে যেসব শর্ত প্রযোজ্য।",
        contentHtml: `<h2>শর্তের স্বীকৃতি</h2><p>এই ওয়েবসাইট ব্রাউজ করা, অর্ডার করা বা আমাদের টিমের সাথে যোগাযোগ করার মাধ্যমে আপনি এই শর্তাবলিতে সম্মত হচ্ছেন। সম্মত না হলে সাইটটি ব্যবহার বা অর্ডার করবেন না। এই শর্ত বাংলাদেশের সব ক্রেতার ক্ষেত্রে প্রযোজ্য, ওয়েবসাইট ও ফোনে দেওয়া অর্ডারসহ।</p><h2>পণ্য, স্পেসিফিকেশন ও দাম</h2><p>পণ্যের বিবরণ, স্পেসিফিকেশন ও ছবি সঠিক রাখতে আমরা চেষ্টা করি। নির্মাতারা কখনো কখনো নোটিশ ছাড়াই স্পেসিফিকেশন, প্যাকেজিং বা বান্ডল বদলান, তাই সামান্য পার্থক্য হতে পারে। সব দাম বাংলাদেশি টাকায় (৳), প্রযোজ্য ভ্যাটসহ এবং ডেলিভারি চার্জ ছাড়া; অর্ডার নিশ্চিত হওয়ার আগে দামের ভুল সংশোধন করা হতে পারে।</p><h2>অর্ডার ও নিশ্চিতকরণ</h2><p>অর্ডার জমা দেওয়া মানে কেনার প্রস্তাব। আমাদের টিম স্টক যাচাই করলে এবং অ্যাডভান্স পেমেন্টের ক্ষেত্রে লেনদেন নিশ্চিত হলে অর্ডার নিশ্চিত হয়। অর্ডারের পর পণ্য না থাকলে আমরা বিকল্প, আংশিক ডেলিভারি বা পূর্ণ রিফান্ডের প্রস্তাব দেব। প্রতারণা বা বারবার ব্যর্থ ডেলিভারির সন্দেহে অর্ডার বাতিল করা হতে পারে।</p><h2>পেমেন্ট</h2><p>ক্যাশ অন ডেলিভারি, bKash, Nagad, Rocket এবং Visa/Mastercard গ্রহণ করা হয়। মোবাইল ওয়ালেট পেমেন্টে যাচাইয়ের জন্য ট্রানজ্যাকশন আইডি প্রয়োজন। অ্যাডভান্স পেমেন্ট কেবল সাইটে প্রকাশিত অফিসিয়াল নম্বরে পাঠাবেন; টাকা পাঠানোর আগে হটলাইনে নম্বর নিশ্চিত করুন।</p><h2>ডেলিভারি</h2><p>অনুমোদিত কুরিয়ার পার্টনারের মাধ্যমে সব ৬৪ জেলায় ডেলিভারি দেওয়া হয়। ডেলিভারির সময় আনুমানিক; আবহাওয়া, ধর্মঘট, ছুটি বা কুরিয়ারের সক্ষমতার কারণে বদলাতে পারে। সঠিক ঠিকানা ও সচল ফোন নম্বর দিতে হবে। ভুল ঠিকানার কারণে বারবার ডেলিভারি ব্যর্থ হলে অর্ডার ফেরত আসতে পারে এবং অ্যাডভান্স পেমেন্ট বাজেয়াপ্ত হতে পারে।</p><h2>ডেলিভারির সময় পরিদর্শন</h2><p>পেমেন্টের আগে কুরিয়ারের সামনে সিল করা বাক্স পরিদর্শন করে দৃশ্যমান ক্ষতি দেখতে পারেন। ট্রানজিটে ক্ষতি হলে সাথে সাথে জানান। পেমেন্টের পর পণ্য খুলে পরীক্ষা করা যায়; তখন পাওয়া ত্রুটি রিটার্ন ও ওয়ারেন্টি পলিসি অনুযায়ী সমাধান করা হয়।</p><h2>রিটার্ন, ওয়ারেন্টি ও সার্ভিস</h2><p>রিটার্ন ও রিফান্ড আমাদের রিটার্ন পলিসি অনুযায়ী এবং ওয়ারেন্টি ক্লেইম ওয়ারেন্টি পলিসি অনুযায়ী পরিচালিত হয়। দুটি নথিই এই শর্তাবলির অংশ।</p><h2>অ্যাকাউন্ট ও সাইট ব্যবহার</h2><p>অ্যাকাউন্ট খুললে দেওয়া তথ্যের সঠিকতা এবং লগইন তথ্যের নিরাপত্তা আপনার দায়িত্ব। সাইটের অপব্যবহার, অননুমোদিত অ্যাক্সেসের চেষ্টা, বড় আকারে ক্যাটালগ স্ক্র্যাপিং বা ভুয়া অর্ডার ও রিভিউ দেওয়া নিষিদ্ধ।</p><h2>মেধাস্বত্ব</h2><p>ডিজিটালমার্ট বিডি নাম, লোগো, লেআউট ও মৌলিক কনটেন্ট আমাদের। নির্মাতার নাম, লোগো ও পণ্যের ছবি সংশ্লিষ্ট মালিকদের এবং পণ্য শনাক্ত করতে ব্যবহৃত হয়।</p><h2>দায়সীমা</h2><p>কোনো অর্ডারের জন্য আমাদের দায় ওই অর্ডারের মূল্যের মধ্যে সীমাবদ্ধ। পণ্যের ত্রুটির কারণে ব্যবসা, ডেটা বা সময়ের ক্ষতির মতো পরোক্ষ ক্ষতির জন্য আমরা দায়ী নই, যেখানে আইন এমন সীমাবদ্ধতা অনুমোদন করে না সেখানে ছাড়া।</p><h2>প্রযোজ্য আইন</h2><p>এই শর্ত বাংলাদেশের আইন অনুযায়ী পরিচালিত এবং বিরোধ ঢাকার আদালতের এখতিয়ারভুক্ত।</p><h2>পরিবর্তন ও যোগাযোগ</h2><p>সেবা বদলালে শর্তাবলি হালনাগাদ হতে পারে; সংশোধনের তারিখ উপরে দেখা যায়। প্রশ্ন থাকলে <a href="/contact">যোগাযোগ পেজ</a> থেকে জানান।</p>`,
        published: true,
        updatedAt: "2026-11-11",
      },
      {
        id: "page-warranty",
        route: "/warranty-policy",
        title: "ওয়ারেন্টি পলিসি",
        slug: "warranty-policy",
        excerpt: "কী কভারেজে আসে, কী আসে না এবং ক্লেইম কীভাবে প্রসেস হয় — কোনো ঝামেলা ছাড়াই।",
        contentHtml: `<h2>ওয়ারেন্টি কভারেজ</h2><p>আমাদের বিক্রি করা বেশিরভাগ পণ্যে বাংলাদেশে ব্র্যান্ডের অনুমোদিত ডিস্ট্রিবিউটরের অফিসিয়াল লোকাল ওয়ারেন্টি থাকে। ওয়ারেন্টির মেয়াদ ও ধরন (ব্র্যান্ড ওয়ারেন্টি বা শপ ওয়ারেন্টি) পণ্যের পেজে এবং ইনভয়েসে লেখা থাকে। শুধু ইন্টারন্যাশনাল ওয়ারেন্টিযুক্ত পণ্য কেনার আগেই তা চিহ্নিত করা হয়; এসব ক্লেইম নির্মাতার গ্লোবাল শর্তের উপর নির্ভর করে এবং প্রয়োজনে ক্রেতার খরচে বিদেশে পাঠাতে হতে পারে।</p><h2>যেসব কভার হয়</h2><p>স্বাভাবিক ব্যবহারে উৎপাদনজনিত ত্রুটি ওয়ারেন্টিতে কভার হয়, যেমন:</p><ul><li>মাদারবোর্ড নষ্ট, র‍্যাম ত্রুটি বা স্টোরেজ ড্রাইভ ফেল করার মতো হার্ডওয়্যার সমস্যা।</li><li>নির্মাতার ডেড-পিক্সেল নীতির মধ্যে পড়া ডিসপ্লে ত্রুটি।</li><li>নির্মাতার ক্যাপাসিটি থ্রেশহোল্ড সাপেক্ষে ওয়ারেন্টি সময়ে ব্যাটারি ফেইল।</li><li>ডিজিটালমার্টের অ্যাসেম্বল করা কাস্টম বিল্ডে আমাদের দেওয়া কম্পোনেন্টের ত্রুটি।</li></ul><h2>যেসব কভার হয় না</h2><ul><li>শারীরিক ক্ষতি, ফাটা স্ক্রিন, বাঁকা ফ্রেম বা ভাঙা পোর্ট।</li><li>তরল, ক্ষয় বা পোকামাকড়ের ক্ষতি।</li><li>ভোল্টেজ সমস্যা, ভুল ভোল্টেজ বা অনুমোদনহীন পিএসইউর কারণে বৈদ্যুতিক ক্ষতি।</li><li>অননুমোদিত মেরামত, পরিবর্তন বা ওয়ারেন্টি সিল ভাঙা।</li><li>কীবোর্ড কিক্যাপ, মাউস ফিট, ইয়ারবাড টিপ ও কেবলের মতো স্বাভাবিক ক্ষয়ের অংশ।</li><li>ডেটা লস — সবসময় নিজের ব্যাকআপ রাখুন।</li></ul><h2>ক্লেইম করবেন যেভাবে</h2><p>পণ্য, ইনভয়েস ও অ্যাকসেসরিজ নিয়ে কম্পিউটার সিটি সেন্টারের সার্ভিস ডেস্কে আসুন, অথবা ক্লেইম শুরু করতে হটলাইনে কল করুন। ঢাকার বাইরে থাকলে কুরিয়ারে পাঠানোর বিষয়ে গাইড করা হবে। ক্লেইম ব্র্যান্ডের সার্ভিস সেন্টারে পাঠানোর আগে আমাদের টেকনিশিয়ান প্রাথমিক ডায়াগনস্টিক করেন।</p><h2>সার্ভিসের সময়</h2><p>ডায়াগনসিস সাধারণত ১–২ কার্যদিবসে শেষ হয়। ব্র্যান্ডের পার্টসের প্রাপ্যতার উপর মেরামত বা রিপ্লেসমেন্টের সময় নির্ভর করে, সাধারণত ৩–১৫ কার্যদিবস। নির্ধারিত সময়ের বেশি লাগলে আমরা আপনাকে জানিয়ে সম্ভাব্য অপশন জানাব।</p><h2>রিপ্লেসমেন্ট ও রিফান্ড</h2><p>ওয়ারেন্টি সময়ে ব্র্যান্ড অরিপেয়ারেবল ত্রুটি নিশ্চিত করলে একই মডেলের রিপ্লেসমেন্ট দেওয়া হয়; মডেল বন্ধ হলে ব্র্যান্ডের নীতি অনুযায়ী সমমানের মডেল বা রিফান্ড দেওয়া হয়। ওয়ারেন্টির আওতায় রিফান্ডে ব্র্যান্ডের অবচয় (depreciation) নিয়ম প্রযোজ্য।</p><h2>ওয়ারেন্টির বাইরের মেরামত</h2><p>ওয়ারেন্টির বাইরের ডিভাইসও আমরা মেরামত করি। কাজ শুরুর আগে কোটেশন দেওয়া হয় এবং আপনার সম্মতি ছাড়া কোনো মেরামত হয় না। পরিবর্তিত পার্টসে সংক্ষিপ্ত সার্ভিস ওয়ারেন্টি প্রযোজ্য, যা সার্ভিস রিসিটে লেখা থাকে।</p><h2>এক্সটেন্ডেড ও শপ ওয়ারেন্টি</h2><p>শপ ওয়ারেন্টিযুক্ত পণ্যের কভারেজ ও শর্ত ইনভয়েসে লেখা থাকে। শপ ওয়ারেন্টি শুধু ডিজিটালমার্ট বিডি থেকে কেনা এবং ইনভয়েস যাচাইযোগ্য পণ্যের ক্ষেত্রে প্রযোজ্য।</p><h2>সার্ভিস ডেস্কে যোগাযোগ</h2><p>ইনভয়েস নম্বর ও ত্রুটির বিবরণ দিয়ে হটলাইনে কল করুন বা ইমেইল করুন। সার্ভিস ডেস্ক বুধ–সোম সকাল ১১টা–রাত ৮টা খোলা; মঙ্গলবার বন্ধ। <a href="/contact">যোগাযোগ পেজ</a> থেকে বিস্তারিত পাবেন।</p>`,
        published: true,
        updatedAt: "2026-11-11",
      },
      {
        id: "page-bulk",
        title: "বাল্ক ও কর্পোরেট অর্ডার",
        slug: "bulk-orders",
        excerpt: "অফিস, স্কুল ও রিসেলারদের জন্য ভলিউম প্রাইসিং, ভ্যাট ইনভয়েস ও নির্ধারিত ডেলিভারি।",
        contentHtml:
          "<p>নতুন অফিসের জন্য দশটি ল্যাপটপ, নাকি স্কুল ল্যাবের জন্য পঞ্চাশটি মনিটর দরকার? আমাদের কর্পোরেট ডেস্ক ভলিউম প্রাইসিং, ভ্যাট ইনভয়েস ও নির্ধারিত সময়ে ডেলিভারি সামলায়।</p><h3>যেভাবে কাজ করে</h3><ul><li>যোগাযোগ ফর্মে মডেলের তালিকা ও পরিমাণ পাঠান।</li><li>আমরা স্টক, লিড টাইম ও লিখিত কোটেশন নিশ্চিত করি।</li><li>ব্যাংক ট্রান্সফার, চেক বা ক্যাশ অন ডেলিভারিতে পেমেন্ট করতে পারেন।</li></ul><p>কোটেশন শুরু করতে <a href=\"/contact\">যোগাযোগ পেজ</a> ব্যবহার করুন অথবা শোরুমে কল করুন।</p>",
        published: true,
        updatedAt: "2026-11-11",
      },
      {
        id: "page-student",
        title: "স্টুডেন্ট ও ক্যাম্পাস প্রোগ্রাম",
        slug: "student-programme",
        excerpt: "শিক্ষার্থী ও শিক্ষকদের জন্য নির্বাচিত ল্যাপটপ ও অ্যাকসেসরিজে বিশেষ ছাড়।",
        contentHtml:
          "<p>বৈধ ক্যাম্পাস আইডি দেখালে নির্বাচিত ল্যাপটপ, মনিটর ও অ্যাকসেসরিজে শিক্ষার্থী ও শিক্ষকরা বাড়তি ছাড় পাবেন।</p><h3>যোগ্যতা</h3><ul><li>যেকোনো সরকারি বা বেসরকারি বিশ্ববিদ্যালয়, কলেজ বা স্কুলের আইডি।</li><li>প্রতি শিক্ষার্থী প্রতি শিক্ষাবর্ষে একটি ইউনিট।</li><li>অফার শুধু নির্বাচিত মডেলের ক্ষেত্রে প্রযোজ্য।</li></ul><p>শোরুমে আইডি দেখান অথবা অর্ডার নিশ্চিত করার সময় আমাদের টিমকে জানান।</p>",
        published: true,
        updatedAt: "2026-11-11",
      },
    ],
    posts: [
      {
        id: "post-1",
        title: "How to choose a laptop for university in 2026",
        slug: "choose-laptop-for-university",
        excerpt: "CPU, RAM, battery and display — the four specs that actually matter for classes and assignments.",
        contentHtml:
          "<p>A university laptop needs to survive four years of notes, browser tabs and the occasional video call. Prioritise a recent mid-range CPU, 16 GB of RAM and a display you can read outdoors.</p><h3>What to skip</h3><p>You rarely need a dedicated GPU for accounting, law or general science. Put the budget into memory, storage and battery instead.</p>",
        cover: "/images/hero/laptop-hero.png",
        author: "DigitalMart team",
        tags: ["laptops", "buying guide"],
        published: true,
        date: "2026-10-18",
      },
      {
        id: "post-2",
        title: "DDR4 vs DDR5: does it matter for your next build?",
        slug: "ddr4-vs-ddr5",
        excerpt: "A practical look at price, platform support and real-world gains before you pick a motherboard.",
        contentHtml:
          "<p>DDR5 is now the default on new Intel and AMD platforms, but DDR4 still makes sense for budget builds. The biggest difference is platform cost, not day-to-day speed for most users.</p><p>Spend the difference on a better power supply or a larger SSD first.</p>",
        cover: "/images/hero/gaming-hero.png",
        author: "DigitalMart team",
        tags: ["components", "guides"],
        published: true,
        date: "2026-10-05",
      },
      {
        id: "post-3",
        title: "Setting up a home office under ৳60,000",
        slug: "home-office-under-60000",
        excerpt: "Monitor, desk essentials and a reliable PC without overspending on specs you will never use.",
        contentHtml:
          "<p>Start with a 24-inch IPS monitor, a comfortable keyboard and a PC with 16 GB of RAM. That combination handles documents, calls and light photo editing comfortably.</p>",
        cover: "/images/hero/desktop-hero.png",
        author: "DigitalMart team",
        tags: ["desktop", "deals"],
        published: true,
        date: "2026-09-22",
      },
    ],
    faqs: [
      {
        id: "faq-1",
        category: "Orders & delivery",
        question: "How long does delivery take?",
        answer:
          "Orders inside Dhaka are usually delivered within 24–48 hours. Deliveries outside Dhaka take 3–5 working days depending on the district and courier schedule.",
        published: true,
      },
      {
        id: "faq-2",
        category: "Orders & delivery",
        question: "What are the delivery charges?",
        answer:
          "Inside Dhaka metro: ৳80. Outside Dhaka: ৳120. Same-day delivery inside Dhaka (orders confirmed before 12:00): ৳250. Charges are confirmed before dispatch.",
        published: true,
      },
      {
        id: "faq-3",
        category: "Orders & delivery",
        question: "Can I pay cash on delivery?",
        answer:
          "Yes. Cash on delivery is available in all 64 districts. You pay the courier after inspecting the sealed box.",
        published: true,
      },
      {
        id: "faq-4",
        category: "Payments",
        question: "Which payment methods do you accept?",
        answer:
          "We accept bKash, Nagad and Rocket mobile wallets, Visa/Mastercard debit and credit cards, and cash on delivery.",
        published: true,
      },
      {
        id: "faq-5",
        category: "Payments",
        question: "How do coupons work?",
        answer:
          "Enter a coupon code in the cart or at checkout. Each coupon has a minimum order value and is applied before delivery charges.",
        published: true,
      },
      {
        id: "faq-6",
        category: "Products & warranty",
        question: "Are the products genuine and locally warranted?",
        answer:
          "Yes. We source from authorised distributors and include official warranty papers wherever the brand offers local warranty.",
        published: true,
      },
      {
        id: "faq-7",
        category: "Products & warranty",
        question: "Can you build a custom PC for me?",
        answer:
          "Yes. Share your budget and workload through the contact form and our team will propose a compatible parts list. Assembly and a 24-hour stress test are included.",
        published: true,
      },
      {
        id: "faq-8",
        category: "Returns & support",
        question: "What is the return window?",
        answer:
          "Eligible products can be returned within 7 days of delivery if the box is unopened or the unit is faulty on arrival. Custom-built PCs are covered by the shop warranty.",
        published: true,
      },
    ],
    offers: coupons.map((coupon, index) => ({
      id: `offer-${index + 1}`,
      title: coupon.label,
      code: coupon.code,
      description:
        coupon.code === "FREESHIP"
          ? "Free delivery anywhere in Bangladesh on qualifying orders."
          : "Apply this code in the cart before checkout to claim the discount.",
      kind: coupon.type,
      value: coupon.value,
      minSpend: coupon.minSpend,
      expires: "2026-12-31",
      href: "/products",
      active: true,
    })),
    team: [
      {
        id: "team-1",
        name: "Imran Hossain",
        role: "Founder & store lead",
        image: "",
        bio: "Started DigitalMart as a repair counter and still personally tests every custom build before delivery.",
        email: "hello@digitalmartbd.com",
        linkedin: "",
        order: 0,
      },
      {
        id: "team-2",
        name: "Farhana Akter",
        role: "Customer support",
        image: "",
        bio: "Handles order confirmations, delivery follow-ups and warranty claims at the service desk.",
        email: "support@digitalmartbd.com",
        linkedin: "",
        order: 1,
      },
      {
        id: "team-3",
        name: "Rashed Karim",
        role: "PC build specialist",
        image: "",
        bio: "Assembles and stress-tests every desktop, from office builds to RTX gaming rigs.",
        email: "builds@digitalmartbd.com",
        linkedin: "",
        order: 2,
      },
      {
        id: "team-4",
        name: "Nusrat Jahan",
        role: "Corporate sales",
        image: "",
        bio: "Prepares quotations for offices, schools and resellers across Bangladesh.",
        email: "sales@digitalmartbd.com",
        linkedin: "",
        order: 3,
      },
    ],
    comments: [
      {
        id: "comment-1",
        author: "Arif Hossain",
        email: "arif@example.com",
        body: "Is the IdeaPad Slim 3 the 15IRH8 model with the 13th-gen i5?",
        target: "Lenovo IdeaPad Slim 3 15IRH8",
        date: "2026-11-02",
        status: "pending",
      },
      {
        id: "comment-2",
        author: "Sadia Rahman",
        email: "sadia@example.com",
        body: "Thanks for the fast delivery in Uttara — the monitor was sealed and perfect.",
        target: "Dell S2421HN 24\" IPS",
        date: "2026-10-29",
        status: "approved",
      },
      {
        id: "comment-3",
        author: "promo-bot",
        email: "spam@example.net",
        body: "Buy cheap followers at the link in my profile.",
        target: "Homepage",
        date: "2026-10-28",
        status: "spam",
      },
    ],
    reviews: [
      ...testimonials.map((review, index) => ({
        id: `review-${index + 1}`,
        productSlug: "",
        productName: review.product,
        author: review.name,
        rating: review.rating,
        title: review.title,
        body: review.body,
        date: review.date,
        status: "approved" as CommentStatus,
      })),
      {
        id: "review-5",
        productSlug: "asus-tuf-gaming-f15",
        productName: "ASUS TUF Gaming F15 (RTX 4050)",
        author: "Tanvir Ahmed",
        rating: 4,
        title: "Runs cool, fans audible under load",
        body: "Temps stay in the low 70s while gaming. The fans are noticeable without headphones but the performance is worth it.",
        date: "2026-11-01",
        status: "pending",
      },
    ],
    questions: [
      {
        id: "question-1",
        productSlug: "asus-tuf-gaming-f15",
        productName: "ASUS TUF Gaming F15 (RTX 4050)",
        author: "Imran",
        question: "Does it support a second SSD upgrade without voiding warranty?",
        date: "2026-11-03",
        answer: "",
        answered: false,
      },
      {
        id: "question-2",
        productSlug: "lenovo-ideapad-slim-3-15irh8",
        productName: "Lenovo IdeaPad Slim 3 15IRH8",
        author: "Mahin",
        question: "Is the RAM soldered or upgradeable?",
        date: "2026-10-31",
        answer: "It has one SO-DIMM slot free, so you can add another 8 GB module.",
        answered: true,
        approved: true,
      },
    ],
  };
}

const LEGACY_PAGE_SEEDS: Record<string, { title: string }> = {
  "page-bulk": { title: "Bulk & corporate orders" },
  "page-student": { title: "Student & campus programme" },
};

function mergePages(stored: SitePage[] | undefined, seeded: SitePage[]) {
  const list = Array.isArray(stored) ? stored : [];
  const upgraded = list.map((page) => {
    const seededPage = seeded.find((item) => item.id === page.id);
    const untouchedSeed = LEGACY_PAGE_SEEDS[page.id] && page.title === LEGACY_PAGE_SEEDS[page.id].title;
    return untouchedSeed && seededPage ? seededPage : page;
  });
  const missing = seeded.filter((page) => page.route && !upgraded.some((item) => item.route === page.route));
  return [...upgraded, ...missing];
}

export function normalizeContent(parsed: Partial<ContentState>): ContentState {
  const seeded = seedContent();
  const migrations = Array.isArray(parsed.migrations) ? parsed.migrations : [];
  let rows = Array.isArray(parsed.rows)
    ? parsed.rows.map((row) => (row.type === "why" ? normalizeWhyRow(row) : row))
    : seeded.rows;

  rows = rows.map((row) =>
    row.type === "categories" && row.title === "Shop by category"
      ? {
          ...row,
          eyebrow: "Featured Category",
          title: "Featured Category",
          description: "Get Your Desired Product from Featured Category!",
        }
      : row
  );

  if (!migrations.includes("section-title-50-v1")) {
    rows = rows.map((row) => {
      if (row.type === "why") {
        return { ...row, heading: { ...row.heading, fontSize: row.heading?.fontSize ?? DEFAULT_TITLE_FONT_SIZE } };
      }
      if (row.type === "categories" || row.type === "products" || row.type === "builders" || row.type === "brands" || row.type === "slider") {
        return { ...row, heading: { ...row.heading, fontSize: row.heading?.fontSize ?? DEFAULT_TITLE_FONT_SIZE } };
      }
      return row;
    });
    migrations.push("section-title-50-v1");
  }

  if (!migrations.includes("builders-row-v1") && !rows.some((row) => row.type === "builders")) {
    const buildersRow = seeded.rows.find((row) => row.type === "builders");
    if (buildersRow) {
      const bestIndex = rows.findIndex((row) => row.id === "row-best");
      const insertAt = bestIndex >= 0 ? bestIndex : rows.length;
      rows = [...rows.slice(0, insertAt), buildersRow, ...rows.slice(insertAt)];
      migrations.push("builders-row-v1");
    }
  }

  return {
    ...seeded,
    ...parsed,
    rows,
    migrations,
    pages: mergePages(parsed.pages, seeded.pages),
  } as ContentState;
}

export function loadContent(): ContentState {
  if (typeof window === "undefined") return seedContent();
  try {
    const raw = window.localStorage.getItem(CONTENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ContentState>;
      if (Array.isArray(parsed.rows)) {
        return normalizeContent(parsed);
      }
    }
  } catch {
    /* corrupted storage — reseed */
  }
  const seeded = seedContent();
  window.localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

export function saveContent(state: ContentState) {
  try {
    window.localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked */
  }
}

export function nextOrder(items: { order: number }[]) {
  return items.reduce((max, item) => Math.max(max, item.order), -1) + 1;
}

export function slugifyContent(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0980-\u09FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatContentDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  const month = monthNames[Number(match[2]) - 1];
  return month ? `${Number(match[3])} ${month} ${match[1]}` : value;
}
