import { NextResponse } from "next/server";
import { getCatalogState } from "@/lib/server/catalog-store";
import type { CatalogProduct } from "@/lib/catalog";
import { defaultSiteSettings } from "@/lib/site-settings";
import { brand } from "@/lib/brand";
import { brandName, formatBDT } from "@/lib/data";

type ChatRole = "user" | "assistant";
type ChatMessage = { role: ChatRole; content: string };

const MAX_MESSAGES = 20;
const MAX_CHARS = 2000;

const stopWords = new Set([
  "the", "and", "for", "with", "under", "best", "price", "prices", "stock", "available", "have", "you", "what",
  "which", "are", "can", "tell", "about", "need", "want", "please", "koto", "kemon", "ache", "dam", "daam", "give",
  "show", "find", "good", "any", "your", "our", "from", "this", "that", "does", "how", "much", "cost",
]);

const rateHits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (rateHits.get(ip) ?? []).filter((time) => now - time < 60_000);
  recent.push(now);
  rateHits.set(ip, recent);
  return recent.length > 20;
}

function sanitizeMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is ChatMessage => {
      if (!item || typeof item !== "object") return false;
      const record = item as Record<string, unknown>;
      return (record.role === "user" || record.role === "assistant") && typeof record.content === "string";
    })
    .slice(-MAX_MESSAGES)
    .map((item) => ({ role: item.role, content: item.content.slice(0, MAX_CHARS) }));
}

function stockLabel(product: CatalogProduct) {
  if (product.stockStatus === "out-of-stock" || product.stock <= 0) return "out of stock";
  if (product.stockStatus === "coming-soon") return "coming soon";
  if (product.stockStatus === "pre-order") return "pre-order";
  if (product.stockStatus === "discontinued") return "discontinued";
  return "in stock";
}

function scoreProduct(product: CatalogProduct, tokens: string[]) {
  const name = product.name.toLowerCase();
  const brand = `${product.brand} ${brandName(product.brand)}`.toLowerCase();
  const category = `${product.category} ${product.subcategory ?? ""} ${product.subSlug ?? ""}`.toLowerCase();
  const sku = product.sku.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    const stem = token.endsWith("s") && token.length > 4 ? token.slice(0, -1) : token;
    if (name.includes(token) || (stem !== token && name.includes(stem))) score += 3;
    if (category.includes(token) || (stem !== token && category.includes(stem))) score += 2;
    if (brand.includes(token)) score += 1;
    if (sku.includes(token)) score += 1;
    if (token === "cctv" && product.category === "cc-cameras") score += 2;
  }
  return score;
}

const categoryIntents: { test: RegExp; slug: string; label: string; strict: boolean }[] = [
  { test: /laptop|ল্যাপটপ/i, slug: "laptops", label: "laptops", strict: true },
  { test: /desktop/i, slug: "desktop-pcs", label: "desktop PCs", strict: true },
  { test: /monitor|মনিটর/i, slug: "monitors", label: "monitors", strict: true },
  { test: /printer|প্রিন্টার/i, slug: "printers", label: "printers", strict: true },
  { test: /router|network|\bwifi\b/i, slug: "networking", label: "networking gear", strict: true },
  { test: /gaming/i, slug: "gaming", label: "gaming gear", strict: false },
  { test: /camera|cctv/i, slug: "cc-cameras", label: "security cameras", strict: true },
  { test: /component|graphics card|\bgpu\b/i, slug: "components", label: "components", strict: true },
  { test: /accessor/i, slug: "accessories", label: "accessories", strict: true },
];

function pickProducts(query: string, products: CatalogProduct[], filterSlug?: string) {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9\u0980-\u09FF+]+/i)
    .filter((token) => token.length >= 3 && !stopWords.has(token));
  if (tokens.length === 0) return [];
  const budgetMatch = query.match(/(?:under|below|within|kom|নিচে)\s*৳?\s*(\d{3,6})/i) ?? query.match(/৳\s*(\d{3,6})/);
  const budget = budgetMatch ? Number(budgetMatch[1]) : null;
  return products
    .filter((product) => product.active)
    .filter((product) => (filterSlug ? product.category === filterSlug : true))
    .map((product) => ({ product, score: scoreProduct(product, tokens) }))
    .filter((entry) => entry.score > 0)
    .filter((entry) => (budget ? entry.product.price <= budget : true))
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price)
    .slice(0, 3)
    .map((entry) => entry.product);
}

function productLines(products: CatalogProduct[]) {
  return products
    .map(
      (product) =>
        `• ${product.name} — ${formatBDT(product.price)} (${stockLabel(product)})\n  /product/${product.slug}`
    )
    .join("\n");
}

function buildFallbackReply(query: string, products: CatalogProduct[]) {
  const text = query.toLowerCase();
  const delivery = defaultSiteSettings.store.delivery;

  if (/^(hi|hello|hey|salam|assalam|আসসালামু|হ্যালো|নমস্কার)/i.test(query.trim())) {
    return `Hello! Welcome to ${brand.name}. I can help with products, prices, stock, delivery charges, order tracking and our PC / CC camera builder. What are you looking for?`;
  }

  if (/(track|order status|order number|my order|অর্ডার|অর্ডার কোথায়|কোথায় আছে)/i.test(text)) {
    return `You can check your order any time with the order number and the phone number you used at checkout:\n/track-order\n\nSigned-in customers can also see every order under /account/orders. For a status update right now, call ${brand.supportPhone}.`;
  }

  if (/(delivery|shipping|ship|charge|courier|ডেলিভারি|কুরিয়ার|চার্জ)/i.test(text)) {
    return `Delivery charges:\n• Inside Dhaka metro — ${formatBDT(delivery.dhaka)} (24–48 hours)\n• Outside Dhaka — ${formatBDT(delivery.outside)} (3–5 working days)\n• Express (same day in Dhaka) — ${formatBDT(delivery.express)}\n\n${delivery.note}`;
  }

  if (/(hour|open|close|time|location|address|showroom|shop|map|ঠিকানা|সময়|খোলা|বন্ধ)/i.test(text)) {
    return `Our showroom is at ${brand.address.oneLine}.\n\nOpen ${brand.hours.compact} (closed ${brand.hours.closedDay}).\nDirections: ${brand.map.link}`;
  }

  if (/(contact|phone|call|number|email|whatsapp|ফোন|নাম্বার|যোগাযোগ|ইমেইল)/i.test(text)) {
    return `Talk to us:\n• Hotline: ${brand.supportPhone} (${brand.hours.compact})\n• Email: ${brand.supportEmail}\n• WhatsApp: ${brand.whatsappHref}`;
  }

  if (/(warranty|return|refund|replace|ওয়ারেন্টি|রিটার্ন|ফেরত)/i.test(text)) {
    return `Every product carries its official brand warranty. Returns and refunds follow our published policies:\n• Warranty: /warranty-policy\n• Returns & refunds: /return-policy\n\nIf something arrived damaged, contact ${brand.supportPhone} within 7 days of delivery.`;
  }

  if (/(payment|pay|bkash|nagad|rocket|card|cod|cash on delivery|পেমেন্ট|বিকাশ|নগদ|ক্যাশ)/i.test(text)) {
    return `You can pay with bKash, Nagad, Rocket, Visa / Mastercard, or cash on delivery (COD). Card and mobile banking details are confirmed before dispatch, so the amount is always clear.`;
  }

  if (/(builder|pc build|custom build|ক্যামেরা সেটআপ|বিল্ডার)/i.test(text)) {
    return `Our builder lets you plan a full PC or CC camera setup step by step — choose components, check compatibility and see the total instantly:\n/builder`;
  }

  if (/(emi|instal|কিস্তি)/i.test(text)) {
    return defaultSiteSettings.store.emiEnabled
      ? defaultSiteSettings.store.emiNote
      : `EMI instalments are not active on the site right now. Call ${brand.supportPhone} and our team will let you know which card offers are available this month.`;
  }

  const intent = categoryIntents.find((entry) => entry.test.test(text));
  const matches = pickProducts(query, products, intent?.strict ? intent.slug : undefined);
  if (matches.length > 0) {
    return `Here are the closest matches:\n\n${productLines(matches)}\n\nWant a different budget or brand? Tell me the range and I'll narrow it down.`;
  }

  if (intent) {
    return `Browse the full ${intent.label} range with live stock and prices here:\n/category/${intent.slug}\n\nIf you share your budget and main use (office, gaming, editing, CCTV), I'll suggest three models that fit.`;
  }

  return `I can help with product picks and prices, stock checks, delivery charges, order tracking, warranty, and the PC / CC camera builder. Try something like “gaming laptop under ৳90,000” or “delivery charge outside Dhaka”.\n\nFor anything urgent, call ${brand.supportPhone}.`;
}

async function askAi(messages: ChatMessage[], products: CatalogProduct[]): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const catalogue = products
    .filter((product) => product.active)
    .slice(0, 60)
    .map((product) => `- ${product.name} | ${formatBDT(product.price)} | ${stockLabel(product)} | /product/${product.slug}`)
    .join("\n");

  const system = `You are the customer assistant for ${brand.name}, a computer and electronics store in Dhaka, Bangladesh.
Facts:
- Showroom: ${brand.address.oneLine}. Open ${brand.hours.compact}, closed ${brand.hours.closedDay}.
- Hotline ${brand.supportPhone}, email ${brand.supportEmail}.
- Delivery: inside Dhaka ${formatBDT(defaultSiteSettings.store.delivery.dhaka)} (24-48h), outside Dhaka ${formatBDT(defaultSiteSettings.store.delivery.outside)} (3-5 days), express ${formatBDT(defaultSiteSettings.store.delivery.express)}. ${defaultSiteSettings.store.delivery.note}
- Payments: bKash, Nagad, Rocket, Visa/Mastercard, cash on delivery.
- Order tracking: /track-order . Policies: /warranty-policy and /return-policy . PC and CC camera builder: /builder .
- Catalogue sample (name | price | stock | link):
${catalogue}
Reply in the customer's language (English or Bengali), in 2-5 short sentences, warm and direct. Only mention products that appear in the catalogue sample. Use plain links that start with / . Never invent prices or stock.`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(15_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
        temperature: 0.4,
        max_tokens: 320,
        messages: [{ role: "system", content: system }, ...messages],
      }),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const reply = body.choices?.[0]?.message?.content?.trim();
    return reply || null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local";
    if (rateLimited(ip)) {
      return NextResponse.json({ error: "Too many messages. Please wait a moment." }, { status: 429 });
    }

    const body = (await request.json()) as { messages?: unknown };
    const messages = sanitizeMessages(body.messages);
    const lastUser = [...messages].reverse().find((message) => message.role === "user");
    if (!lastUser || !lastUser.content.trim()) {
      return NextResponse.json({ error: "Please type a question first." }, { status: 400 });
    }

    let products: CatalogProduct[] = [];
    try {
      products = (await getCatalogState()).products;
    } catch {
      products = [];
    }

    const aiReply = await askAi(messages, products);
    const reply = aiReply ?? buildFallbackReply(lastUser.content, products);
    return NextResponse.json({ reply, provider: aiReply ? "ai" : "assistant" });
  } catch {
    return NextResponse.json({ error: "The assistant is unavailable right now." }, { status: 500 });
  }
}
