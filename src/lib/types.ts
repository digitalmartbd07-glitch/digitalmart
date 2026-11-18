export type Spec = { label: string; value: string };

export type ProductBadge = "new" | "hot" | "featured";

export type Category = {
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  group: "computing" | "components" | "gaming" | "accessories" | "office";
  icon:
    | "laptop"
    | "desktop"
    | "monitor"
    | "cpu"
    | "gaming"
    | "headset"
    | "router"
    | "printer"
    | "watch"
    | "storage"
    | "camera";
  tint: string;
  subcategories: { slug: string; name: string }[];
};

export type Brand = {
  slug: string;
  name: string;
  origin: string;
  note: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  subcategory?: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewCount: number;
  stock: number;
  sku: string;
  badge?: ProductBadge;
  images: string[];
  short: string;
  description: string[];
  highlights: string[];
  specs: Spec[];
  warranty: string;
  tags?: string[];
  sold: number;
};

export type Review = {
  id: string;
  name: string;
  city: string;
  rating: number;
  title: string;
  body: string;
  product: string;
  date: string;
  verified: boolean;
};

export type HeroSlide = {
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
};

export type CartLine = { slug: string; qty: number };

export type CheckoutDetails = {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  area: string;
  note: string;
  delivery: string;
  payment: string;
  trxId?: string;
};

export type PlacedOrder = {
  id: string;
  date: string;
  items: { slug: string; name: string; price: number; qty: number; image: string }[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
  payment: string;
  status: string;
  customer: CheckoutDetails;
};
