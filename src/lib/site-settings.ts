import { brand, marqueeNotice } from "./brand";

export type VisibilityItem = {
  id: string;
  label: string;
  href: string;
  visible: boolean;
};

export type FooterColumn = {
  id: string;
  title: string;
  links: VisibilityItem[];
};

export type MembershipItem = {
  id: string;
  label: string;
  image: string;
  href: string;
  visible: boolean;
};

export type SocialIcon = "facebook" | "youtube" | "instagram" | "linkedin" | "x" | "whatsapp" | "tiktok";

export type SocialLink = {
  id: string;
  label: string;
  href: string;
  icon: SocialIcon;
  visible: boolean;
};

export type FooterSettings = {
  about: string;
  columns: FooterColumn[];
  membership: MembershipItem[];
  socials: SocialLink[];
  mapLabel: string;
  mapHref: string;
};

export type MarqueeItem = {
  id: string;
  text: string;
  visible: boolean;
};

export type HeaderActionSettings = {
  account: { visible: boolean; label: string; caption: string };
  wishlist: { visible: boolean; label: string };
  compare: { visible: boolean; label: string };
  cart: { visible: boolean; label: string };
  builder: { visible: boolean; label: string; caption: string; href: string };
};

export type StoreSettings = {
  emiEnabled: boolean;
  emiNote: string;
  delivery: {
    dhaka: number;
    outside: number;
    express: number;
    note: string;
  };
};

export type IdentitySettings = {
  storeName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  banner: {
    enabled: boolean;
    image: string;
    link: string;
    /** Banner image opacity, 0–100. Missing = 100. */
    opacity?: number;
  };
};

export type ChatSettings = {
  enabled: boolean;
  title: string;
  welcome: string;
};

export type ProductPageSettings = {
  gallery: boolean;
  banner: boolean;
  quickOverview: boolean;
  shortSpecsTab: boolean;
  questionsTab: boolean;
  reviewsTab: boolean;
  related: boolean;
  trustStrip: boolean;
  sellerNote: boolean;
  stickyGallery: boolean;
};

export type PopupMedia = "none" | "image" | "video";

export type PopupItem = {
  id: string;
  enabled: boolean;
  title: string;
  text: string;
  media: PopupMedia;
  image: string;
  videoUrl: string;
  link: string;
  linkLabel: string;
  oncePerSession: boolean;
};

export type PopupSettings = {
  items: PopupItem[];
};

export type SeoSettings = {
  siteTitle: string;
  titleTemplate: string;
  description: string;
  /** Comma-separated keyword list. */
  keywords: string;
  ogImage: string;
  twitterHandle: string;
  googleVerification: string;
  bingVerification: string;
  noindex: boolean;
};

export type SiteSettings = {
  identity: IdentitySettings;
  seo: SeoSettings;
  marquee: {
    enabled: boolean;
    speed: number;
    items: MarqueeItem[];
  };
  topLinks: VisibilityItem[];
  nav: VisibilityItem[];
  actions: HeaderActionSettings;
  extras: VisibilityItem[];
  footer: FooterSettings;
  store: StoreSettings;
  chat: ChatSettings;
  productPage: ProductPageSettings;
  popups: PopupSettings;
};

const defaultNav: VisibilityItem[] = [
  { id: "nav-laptops", label: "Laptop", href: "/category/laptops", visible: true },
  { id: "nav-desktop-pcs", label: "Desktop", href: "/category/desktop-pcs", visible: true },
  { id: "nav-components", label: "Components", href: "/category/components", visible: true },
  { id: "nav-monitors", label: "Monitor", href: "/category/monitors", visible: true },
  { id: "nav-cc-cameras", label: "Camera Security", href: "/category/cc-cameras", visible: true },
  { id: "nav-networking", label: "Networking", href: "/category/networking", visible: true },
  { id: "nav-printers", label: "Printer", href: "/category/printers", visible: true },
  { id: "nav-gaming", label: "Gaming", href: "/category/gaming", visible: true },
  { id: "nav-gadgets", label: "Gadgets", href: "/products?tag=gadgets", visible: true },
  { id: "nav-accessories", label: "Accessories", href: "/category/accessories", visible: true },
];

const defaultFooter: FooterSettings = {
  about:
    "Bangladesh's trusted destination for laptops, desktop PCs, components and gaming gear. Genuine products, transparent pricing and delivery across all 64 districts.",
  columns: [
    {
      id: "footer-company",
      title: "About Company",
      links: [
        { id: "footer-about", label: "About Us", href: "/about", visible: true },
        { id: "footer-blog", label: "Blog", href: "/faq", visible: true },
        { id: "footer-contact", label: "Contact Us", href: "/contact", visible: true },
        { id: "footer-privacy", label: "Privacy Policy", href: "/privacy-policy", visible: true },
        { id: "footer-brand", label: "Our Brand", href: "/products", visible: true },
        { id: "footer-faq", label: "FAQ", href: "/faq", visible: true },
      ],
    },
    {
      id: "footer-help",
      title: "Customer Help",
      links: [
        { id: "footer-warranty", label: "Warranty", href: "/warranty-policy", visible: true },
        { id: "footer-repair", label: "Repair and Services", href: "/contact", visible: true },
        { id: "footer-refund", label: "Refund And Return Policy", href: "/return-policy", visible: true },
        { id: "footer-terms", label: "Terms and Conditions", href: "/terms", visible: true },
        { id: "footer-cookie", label: "Cookie Policy", href: "/privacy-policy", visible: true },
        { id: "footer-tracking", label: "Order Tracking", href: "/account/orders", visible: true },
      ],
    },
    {
      id: "footer-service",
      title: "Customer Service",
      links: [
        { id: "footer-login", label: "Login & Register", href: "/login", visible: true },
        { id: "footer-account", label: "My Account", href: "/account", visible: true },
        { id: "footer-ordering", label: "Order Procedure", href: "/faq#delivery", visible: true },
        { id: "footer-delivery", label: "Delivery Method", href: "/faq#delivery", visible: true },
        { id: "footer-payment", label: "Payment Method", href: "/faq#payments", visible: true },
        { id: "footer-help-link", label: "Customer Help", href: "/contact", visible: true },
      ],
    },
  ],
  membership: [
    { id: "mem-bcs", label: "BCS", image: "", href: "", visible: true },
    { id: "mem-ecs", label: "ECS", image: "", href: "", visible: true },
    { id: "mem-c-cab", label: "C-Cab", image: "", href: "", visible: true },
    { id: "mem-swicta", label: "Swicta", image: "", href: "", visible: true },
  ],
  socials: [
    { id: "social-facebook", label: "Facebook", href: "https://www.facebook.com/digitalmartbd", icon: "facebook", visible: true },
    { id: "social-youtube", label: "YouTube", href: "https://www.youtube.com/@digitalmartbd", icon: "youtube", visible: true },
    { id: "social-instagram", label: "Instagram", href: "https://www.instagram.com/digitalmartbd", icon: "instagram", visible: true },
  ],
  mapLabel: "Find us on Google Maps",
  mapHref: brand.map.link,
};

export const defaultProductPageSettings: ProductPageSettings = {
  gallery: true,
  banner: true,
  quickOverview: true,
  shortSpecsTab: true,
  questionsTab: true,
  reviewsTab: true,
  related: true,
  trustStrip: false,
  sellerNote: false,
  stickyGallery: false,
};

export const defaultSiteSettings: SiteSettings = {
  identity: {
    storeName: brand.name,
    tagline: "Secure · Smart · Digital",
    logoUrl: "",
    faviconUrl: "",
    banner: { enabled: false, image: "", link: "", opacity: 100 },
  },
  seo: {
    siteTitle: "DigitalMart BD — laptops, desktop PCs, components & gaming gear",
    titleTemplate: "%s | DigitalMart BD",
    description:
      "Shop genuine laptops, desktop PCs, monitors, PC components, gaming gear and accessories in Bangladesh. Cash on delivery, bKash and Nagad, nationwide delivery.",
    keywords:
      "laptop price in Bangladesh, gaming laptop BD, desktop PC Bangladesh, monitor price BD, graphics card BD, DigitalMart BD",
    ogImage: "/images/brand/og-cover.png",
    twitterHandle: "",
    googleVerification: "",
    bingVerification: "",
    noindex: false,
  },
  marquee: {
    enabled: true,
    speed: 48,
    items: [{ id: "mq-1", text: marqueeNotice, visible: true }],
  },
  topLinks: [
    { id: "tl-1", label: `Hotline: ${brand.supportPhone}`, href: brand.supportPhoneHref, visible: true },
    { id: "tl-2", label: "Track order", href: "/account/orders", visible: true },
    { id: "tl-3", label: "Today's deals", href: "/products?deal=1", visible: true },
    { id: "tl-4", label: "Help centre", href: "/contact", visible: true },
  ],
  nav: defaultNav,
  actions: {
    account: { visible: true, label: "Login / Register", caption: "Account" },
    wishlist: { visible: true, label: "Wishlist" },
    compare: { visible: true, label: "Compare" },
    cart: { visible: true, label: "Cart" },
    builder: {
      visible: true,
      label: "PC & CC camera builder",
      caption: "Custom setup",
      href: "/builder",
    },
  },
  extras: [],
  footer: defaultFooter,
  store: {
    emiEnabled: false,
    emiNote: "0% EMI on selected cards & purchases over ৳20,000",
    delivery: {
      dhaka: 80,
      outside: 120,
      express: 250,
      note: "Final delivery charge may vary with your exact location and product weight. We confirm before dispatch.",
    },
  },
  chat: {
    enabled: true,
    title: "DigitalMart Assistant",
    welcome:
      "Hi! I'm the DigitalMart assistant. Ask me about products, prices, stock, delivery charges or order tracking — I'll help you find the right fit.",
  },
  productPage: defaultProductPageSettings,
  popups: {
    items: [
      {
        id: "popup-under-construction",
        enabled: true,
        title: "",
        text: "",
        media: "image",
        image: "/images/popups/under-construction.jpg",
        videoUrl: "",
        link: "",
        linkLabel: "",
        oncePerSession: true,
      },
    ],
  },
};

export function newPopupItem(): PopupItem {
  return {
    id: `popup-${Date.now().toString(36)}`,
    enabled: true,
    title: "New popup",
    text: "",
    media: "none",
    image: "",
    videoUrl: "",
    link: "",
    linkLabel: "",
    oncePerSession: true,
  };
}

export const SETTINGS_STORAGE_KEY = "dm_site_settings_v3";

function normalizePopups(stored: Partial<SiteSettings>["popups"] | undefined): PopupSettings {
  if (!stored || !Array.isArray(stored.items)) return defaultSiteSettings.popups;
  return {
    items: stored.items
      .filter((item) => Boolean(item) && typeof item === "object")
      .map((item, index) => ({
        id: typeof item.id === "string" && item.id ? item.id : `popup-${index + 1}`,
        enabled: item.enabled !== false,
        title: typeof item.title === "string" ? item.title : "",
        text: typeof item.text === "string" ? item.text : "",
        media: item.media === "image" || item.media === "video" ? item.media : "none",
        image: typeof item.image === "string" ? item.image : "",
        videoUrl: typeof item.videoUrl === "string" ? item.videoUrl : "",
        link: typeof item.link === "string" ? item.link : "",
        linkLabel: typeof item.linkLabel === "string" ? item.linkLabel : "",
        oncePerSession: item.oncePerSession !== false,
      })),
  };
}

export function mergeSettings(stored: Partial<SiteSettings> | null | undefined): SiteSettings {
  if (!stored) return defaultSiteSettings;
  const marquee = stored.marquee ?? defaultSiteSettings.marquee;
  const actions = stored.actions ?? defaultSiteSettings.actions;
  const store = stored.store ?? defaultSiteSettings.store;
  const footer = stored.footer;
  const identity = stored.identity;
  const delivery = { ...defaultSiteSettings.store.delivery, ...(store.delivery ?? {}) };
  const cartAction = { ...defaultSiteSettings.actions.cart, ...actions.cart };
  if (cartAction.label === "My cart") cartAction.label = "Cart";
  const accountAction = { ...defaultSiteSettings.actions.account, ...actions.account };
  if (accountAction.label === "Login / register") accountAction.label = "Login / Register";
  return {
    identity: {
      ...defaultSiteSettings.identity,
      ...identity,
      banner: { ...defaultSiteSettings.identity.banner, ...(identity?.banner ?? {}) },
    },
    seo: {
      ...defaultSiteSettings.seo,
      ...(stored.seo ?? {}),
      // Old default baked into saved docs — upgrade it to the branded share cover.
      ...(stored.seo?.ogImage === "/images/hero/gaming-hero.png"
        ? { ogImage: defaultSiteSettings.seo.ogImage }
        : {}),
    },
    marquee: {
      ...defaultSiteSettings.marquee,
      ...marquee,
      items: Array.isArray(marquee.items) ? marquee.items : defaultSiteSettings.marquee.items,
    },
    topLinks: Array.isArray(stored.topLinks) ? stored.topLinks : defaultSiteSettings.topLinks,
    nav: Array.isArray(stored.nav) ? stored.nav : defaultSiteSettings.nav,
    actions: {
      account: accountAction,
      wishlist: { ...defaultSiteSettings.actions.wishlist, ...actions.wishlist },
      compare: { ...defaultSiteSettings.actions.compare, ...actions.compare },
      cart: cartAction,
      builder: { ...defaultSiteSettings.actions.builder, ...actions.builder },
    },
    extras: Array.isArray(stored.extras) ? stored.extras : defaultSiteSettings.extras,
    footer: {
      about: footer?.about ?? defaultSiteSettings.footer.about,
      columns:
        Array.isArray(footer?.columns) && footer.columns.length > 0
          ? footer.columns
          : defaultSiteSettings.footer.columns,
      membership: Array.isArray(footer?.membership) ? footer.membership : defaultSiteSettings.footer.membership,
      socials: Array.isArray(footer?.socials) ? footer.socials : defaultSiteSettings.footer.socials,
      mapLabel: footer?.mapLabel ?? defaultSiteSettings.footer.mapLabel,
      mapHref: footer?.mapHref ?? defaultSiteSettings.footer.mapHref,
    },
    store: {
      ...defaultSiteSettings.store,
      ...store,
      delivery,
    },
    chat: {
      ...defaultSiteSettings.chat,
      ...(stored.chat ?? {}),
    },
    productPage: {
      ...defaultProductPageSettings,
      ...(stored.productPage ?? {}),
    },
    popups: normalizePopups(stored.popups),
  };
}
