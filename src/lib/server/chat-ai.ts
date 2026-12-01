import { getCatalogState } from "@/lib/server/catalog-store";
import type { CatalogProduct } from "@/lib/catalog";
import { defaultSiteSettings } from "@/lib/site-settings";
import { brand } from "@/lib/brand";
import { brandName, formatBDT } from "@/lib/data";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type ChatLanguage = "bn" | "en" | "banglish";

const BANGLA_SCRIPT = /[\u0980-\u09FF]/;

const BANGLISH_MARKERS = new Set([
  "koto", "kemon", "kemno", "dam", "daam", "dame", "ache", "achhe", "achen", "apni", "ami", "amar",
  "taka", "tk", "lagbe", "lagbo", "chai", "chaite", "kivabe", "kibhabe", "kothay", "keno", "hobe",
  "korbo", "kore", "korte", "koren", "korun", "bhai", "vai", "vaiya", "bhaiya", "bolun", "bolbo",
  "janan", "janabo", "valo", "bhalo", "onek", "kom", "beshi", "sosta", "niye", "nite", "pathao",
  "kine", "kinbo", "dekhan", "dekhao", "bolen", "bolun", "dibo", "den", "din", "dao", "nai",
]);

const stopWords = new Set([
  "the", "and", "for", "with", "under", "best", "price", "prices", "stock", "available", "have", "you", "what",
  "which", "are", "can", "tell", "about", "need", "want", "please", "koto", "kemon", "ache", "dam", "daam", "give",
  "show", "find", "good", "any", "your", "our", "from", "this", "that", "does", "how", "much", "cost",
]);

export function detectLanguage(text: string): ChatLanguage {
  if (BANGLA_SCRIPT.test(text)) return "bn";
  const tokens = text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  if (tokens.some((token) => BANGLISH_MARKERS.has(token))) return "banglish";
  return "en";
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
  const brandText = `${product.brand} ${brandName(product.brand)}`.toLowerCase();
  const category = `${product.category} ${product.subcategory ?? ""} ${product.subSlug ?? ""}`.toLowerCase();
  const sku = product.sku.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    const stem = token.endsWith("s") && token.length > 4 ? token.slice(0, -1) : token;
    if (name.includes(token) || (stem !== token && name.includes(stem))) score += 3;
    if (category.includes(token) || (stem !== token && category.includes(stem))) score += 2;
    if (brandText.includes(token)) score += 1;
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

export function buildFallbackReply(query: string, products: CatalogProduct[]) {
  const text = query.toLowerCase();
  const delivery = defaultSiteSettings.store.delivery;
  const lang = detectLanguage(query);
  const pick = (en: string, bn: string, banglish: string) =>
    lang === "bn" ? bn : lang === "banglish" ? banglish : en;

  if (/^(hi|hello|hey|salam|assalam|assalamu|আসসালামু|হ্যালো|নমস্কার)/i.test(query.trim())) {
    return pick(
      `Hello! Welcome to ${brand.name}. I can help with products, prices, stock, delivery charges, order tracking and our PC / CC camera builder. What are you looking for?`,
      `হ্যালো! ${brand.name}-তে স্বাগতম। পণ্য, দাম, স্টক, ডেলিভারি চার্জ, অর্ডার ট্র্যাকিং আর PC / CC ক্যামেরা বিল্ডার নিয়ে সাহায্য করতে পারি। আপনি কী খুঁজছেন?`,
      `Hello! ${brand.name} te swagatam. Product, dam, stock, delivery charge, order tracking ar PC / CC camera builder niye help korte pari. Apni ki khujchen?`
    );
  }

  if (/(track|order status|order number|my order|অর্ডার|অর্ডার কোথায়|কোথায় আছে|অর্ডার কোথায়|ordar)/i.test(text)) {
    return pick(
      `You can check your order any time with the order number and the phone number you used at checkout:\n/track-order\n\nSigned-in customers can also see every order under /account/orders. For a status update right now, call ${brand.supportPhone}.`,
      `অর্ডার নম্বর আর চেকআউটে দেওয়া মোবাইল নম্বর দিয়ে যেকোনো সময় অর্ডার দেখতে পারবেন:\n/track-order\n\nলগইন থাকলে /account/orders-এ সব অর্ডার দেখতে পাবেন। এখনই আপডেট চাইলে কল করুন ${brand.supportPhone}।`,
      `Order number ar checkout e deya mobile number diye jekono somoy order dekha jabe:\n/track-order\n\nLogin thakle /account/orders e sob order dekha jabe. Ekhoni update chaile call korun ${brand.supportPhone}.`
    );
  }

  if (/(delivery|shipping|ship|charge|courier|ডেলিভারি|কুরিয়ার|চার্জ|deliver)/i.test(text)) {
    return pick(
      `Delivery charges:\n• Inside Dhaka metro — ${formatBDT(delivery.dhaka)} (24–48 hours)\n• Outside Dhaka — ${formatBDT(delivery.outside)} (3–5 working days)\n• Express (same day in Dhaka) — ${formatBDT(delivery.express)}\n\n${delivery.note}`,
      `ডেলিভারি চার্জ:\n• ঢাকা সিটির ভিতরে — ${formatBDT(delivery.dhaka)} (২৪–৪৮ ঘণ্টা)\n• ঢাকার বাইরে — ${formatBDT(delivery.outside)} (৩–৫ কর্মদিবস)\n• এক্সপ্রেস (ঢাকায় একই দিনে) — ${formatBDT(delivery.express)}\n\nচূড়ান্ত চার্জ আপনার লোকেশন ও পণ্যের ওজনের উপর নির্ভর করে। ডিসপ্যাচের আগে আমরা নিশ্চিত করি।`,
      `Delivery charge:\n• Dhaka city er vitore — ${formatBDT(delivery.dhaka)} (24–48 ghonta)\n• Dhakar baire — ${formatBDT(delivery.outside)} (3–5 kajdibosh)\n• Express (Dhaka te ekoi dine) — ${formatBDT(delivery.express)}\n\nFinal charge apnar location ar product er ojon er upor depend kore. Dispatch er age amra confirm kori.`
    );
  }

  if (/(hour|open|close|time|location|address|showroom|shop|map|ঠিকানা|সময়|খোলা|বন্ধ|kothay|dokan)/i.test(text)) {
    return pick(
      `Our showroom is at ${brand.address.oneLine}.\n\nOpen ${brand.hours.compact} (closed ${brand.hours.closedDay}).\nDirections: ${brand.map.link}`,
      `আমাদের শোরুম: ${brand.address.oneLine}।\n\nখোলা ${brand.hours.compact} (${brand.hours.closedDay} বন্ধ)।\nদিকনির্দেশনা: ${brand.map.link}`,
      `Amader showroom: ${brand.address.oneLine}.\n\nKhola ${brand.hours.compact} (${brand.hours.closedDay} bondho).\nDirections: ${brand.map.link}`
    );
  }

  if (/(contact|phone|call|number|email|whatsapp|ফোন|নাম্বার|যোগাযোগ|ইমেইল|jogajog|number)/i.test(text)) {
    return pick(
      `Talk to us:\n• Hotline: ${brand.supportPhone} (${brand.hours.compact})\n• Email: ${brand.supportEmail}\n• WhatsApp: ${brand.whatsappHref}`,
      `যোগাযোগ করুন:\n• হটলাইন: ${brand.supportPhone} (${brand.hours.compact})\n• ইমেইল: ${brand.supportEmail}\n• WhatsApp: ${brand.whatsappHref}`,
      `Jogajog korun:\n• Hotline: ${brand.supportPhone} (${brand.hours.compact})\n• Email: ${brand.supportEmail}\n• WhatsApp: ${brand.whatsappHref}`
    );
  }

  if (/(warranty|return|refund|replace|ওয়ারেন্টি|রিটার্ন|ফেরত|warenty)/i.test(text)) {
    return pick(
      `Every product carries its official brand warranty. Returns and refunds follow our published policies:\n• Warranty: /warranty-policy\n• Returns & refunds: /return-policy\n\nIf something arrived damaged, contact ${brand.supportPhone} within 7 days of delivery.`,
      `প্রতিটি পণ্যে ব্র্যান্ডের অফিসিয়াল ওয়ারেন্টি থাকে। রিটার্ন ও রিফান্ড আমাদের প্রকাশিত পলিসি অনুযায়ী:\n• ওয়ারেন্টি: /warranty-policy\n• রিটার্ন ও রিফান্ড: /return-policy\n\nপণ্য ক্ষতিগ্রস্ত অবস্থায় পেলে ডেলিভারির ৭ দিনের মধ্যে ${brand.supportPhone} নম্বরে জানান।`,
      `Prottek product e brand er official warranty thake. Return ar refund amader policy onujayi:\n• Warranty: /warranty-policy\n• Return & refund: /return-policy\n\nProduct damaged obosthay pele delivery er 7 diner moddhe ${brand.supportPhone} e janan.`
    );
  }

  if (/(payment|pay|bkash|nagad|rocket|card|cod|cash on delivery|পেমেন্ট|বিকাশ|নগদ|ক্যাশ|taka debo)/i.test(text)) {
    return pick(
      `You can pay with bKash, Nagad, Rocket, Visa / Mastercard, or cash on delivery (COD). Card and mobile banking details are confirmed before dispatch, so the amount is always clear.`,
      `bKash, Nagad, Rocket, Visa / Mastercard অথবা ক্যাশ অন ডেলিভারি (COD) — যেকোনোটা ব্যবহার করতে পারবেন। কার্ড ও মোবাইল ব্যাংকিংয়ের বিস্তারিত ডিসপ্যাচের আগে কনফার্ম করা হয়, তাই টাকার হিসাব সবসময় পরিষ্কার থাকে।`,
      `bKash, Nagad, Rocket, Visa / Mastercard ba Cash on Delivery (COD) — jekono ta use korte parben. Card ar mobile banking er detail dispatch er age confirm kora hoy, tai taka r hisab sob somoy clear thake.`
    );
  }

  if (/(builder|pc build|custom build|ক্যামেরা সেটআপ|বিল্ডার|build)/i.test(text)) {
    return pick(
      `Our builder lets you plan a full PC or CC camera setup step by step — choose components, check compatibility and see the total instantly:\n/builder`,
      `আমাদের বিল্ডার দিয়ে ধাপে ধাপে পুরো PC অথবা CC ক্যামেরা সেটআপ প্ল্যান করতে পারবেন — কম্পোনেন্ট বাছাই, কম্প্যাটিবিলিটি চেক আর সাথে সাথে টোটাল দেখতে পাবেন:\n/builder`,
      `Amader builder diye step by step pura PC ba CC camera setup plan korte parben — component select, compatibility check ar sathe sathe total dekhte parben:\n/builder`
    );
  }

  if (/(emi|instal|কিস্তি|kisti)/i.test(text)) {
    return defaultSiteSettings.store.emiEnabled
      ? defaultSiteSettings.store.emiNote
      : pick(
          `EMI instalments are not active on the site right now. Call ${brand.supportPhone} and our team will let you know which card offers are available this month.`,
          `এই মুহূর্তে সাইটে EMI চালু নেই। ${brand.supportPhone} নম্বরে কল করুন — এই মাসে কোন কার্ডে কী অফার আছে তা দল জানিয়ে দেবে।`,
          `Ei muhurte site e EMI chalu nai. ${brand.supportPhone} e call korun — ei mash e kon card e ki offer ache team janiye dibe.`
        );
  }

  const intent = categoryIntents.find((entry) => entry.test.test(text));
  const matches = pickProducts(query, products, intent?.strict ? intent.slug : undefined);
  if (matches.length > 0) {
    return pick(
      `Here are the closest matches:\n\n${productLines(matches)}\n\nWant a different budget or brand? Tell me the range and I'll narrow it down.`,
      `সবচেয়ে কাছাকাছি অপশনগুলো:\n\n${productLines(matches)}\n\nঅন্য বাজেট বা ব্র্যান্ড চাইলে জানান — আরও নিখুঁতভাবে সাজিয়ে দেব।`,
      `Kachakachi option gulo:\n\n${productLines(matches)}\n\nOnno budget ba brand chaile janan — aro perfect kore sajiye debo.`
    );
  }

  if (intent) {
    return pick(
      `Browse the full ${intent.label} range with live stock and prices here:\n/category/${intent.slug}\n\nIf you share your budget and main use (office, gaming, editing, CCTV), I'll suggest three models that fit.`,
      `সব ${intent.label} লাইভ স্টক ও দামসহ দেখুন:\n/category/${intent.slug}\n\nবাজেট আর ব্যবহার (অফিস, গেমিং, এডিটিং, সিসিটিভি) জানালে ৩টি মডেল সাজেস্ট করব।`,
      `Sob ${intent.label} live stock ar dam soho dekhen:\n/category/${intent.slug}\n\nBudget ar use (office, gaming, editing, CCTV) janale 3 ta model suggest korbo.`
    );
  }

  return pick(
    `I can help with product picks and prices, stock checks, delivery charges, order tracking, warranty, and the PC / CC camera builder. Try something like “gaming laptop under ৳90,000” or “delivery charge outside Dhaka”.\n\nFor anything urgent, call ${brand.supportPhone}.`,
    `আমি পণ্য বাছাই ও দাম, স্টক, ডেলিভারি চার্জ, অর্ডার ট্র্যাকিং, ওয়ারেন্টি আর PC / CC ক্যামেরা বিল্ডার নিয়ে সাহায্য করতে পারি। যেমন লিখতে পারেন “৯০,০০০ টাকার মধ্যে গেমিং ল্যাপটপ” বা “ঢাকার বাইরে ডেলিভারি চার্জ”।\n\nজরুরি কিছু হলে কল করুন ${brand.supportPhone}।`,
    `Ami product select ar dam, stock, delivery charge, order tracking, warranty ar PC / CC camera builder niye help korte pari. Jemon likhte paren “90000 takar moddhe gaming laptop” ba “Dhakar baire delivery charge”.\n\nJoruri kichu hole call korun ${brand.supportPhone}.`
  );
}

async function askOpenAi(messages: ChatTurn[], products: CatalogProduct[]): Promise<string | null> {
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
Reply in the same language and style the customer used: English, Bengali in Bangla script, or Banglish (Bengali written with Latin letters). If the customer mixes languages, mirror their mix. Keep it to 2-5 short sentences, warm and direct. Only mention products that appear in the catalogue sample. Use plain links that start with / . Never invent prices or stock.`;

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

export async function generateAssistantReply(
  history: ChatTurn[],
  query: string
): Promise<{ reply: string; provider: "ai" | "assistant" }> {
  let products: CatalogProduct[] = [];
  try {
    products = (await getCatalogState()).products;
  } catch {
    products = [];
  }

  const aiReply = await askOpenAi(history, products);
  return { reply: aiReply ?? buildFallbackReply(query, products), provider: aiReply ? "ai" : "assistant" };
}
