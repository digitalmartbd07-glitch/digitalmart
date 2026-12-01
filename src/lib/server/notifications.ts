import { ObjectId } from "mongodb";
import { COLLECTIONS, getDb } from "@/lib/server/db";
import {
  DEFAULT_NOTIFY_EMAILS,
  emailLayout,
  esc,
  getMailConfig,
  getNotifyRecipients,
  money,
  sendMail,
} from "@/lib/server/mailer";

export type NotificationType =
  | "login"
  | "register"
  | "order"
  | "order-status"
  | "review"
  | "question"
  | "contact"
  | "password-reset"
  | "security";

export type NotificationEmailState = {
  status: "pending" | "sent" | "failed" | "pending_config" | "none";
  error: string | null;
  sentAt: Date | null;
};

export type NotificationDoc = {
  _id?: ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  customer: { name: string; email: string; phone: string } | null;
  adminMail: {
    subject: string;
    html: string;
    recipients: string[];
    status: NotificationEmailState["status"];
    error: string | null;
    sentAt: Date | null;
  };
  customerMail: {
    email: string;
    subject: string;
    html: string;
    status: NotificationEmailState["status"];
    error: string | null;
    sentAt: Date | null;
  } | null;
  read: boolean;
  createdAt: Date;
};

export type OrderSummary = {
  orderNumber: string;
  customer: { name: string; email: string; phone: string; address?: string; city?: string; area?: string; note?: string };
  items: { name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  delivery: { label: string; eta: string; charge: number };
  payment: { label: string; trxId: string | null; status: string };
  total: number;
  status: string;
  createdAt: string;
};

const dhakaTime = (value: Date | string = new Date()) =>
  new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://digitalmartbd.com").replace(/\/$/, "");
const productUrl = (slug: string) => `${siteUrl()}/product/${encodeURIComponent(slug)}`;

function itemsTable(order: OrderSummary, showPrice = true) {
  const rows = order.items
    .map(
      (item) => `<tr>
        <td style="padding:8px 10px;border-bottom:1px solid #eef1f5;font-size:12.5px;color:#16202e">${esc(item.name)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eef1f5;font-size:12.5px;color:#475569;text-align:center">${item.qty}</td>
        ${showPrice ? `<td style="padding:8px 10px;border-bottom:1px solid #eef1f5;font-size:12.5px;color:#475569;text-align:right">${money(item.price)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eef1f5;font-size:12.5px;color:#16202e;font-weight:600;text-align:right">${money(item.price * item.qty)}</td>` : ""}
      </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:14px 0 6px;border:1px solid #eef1f5;border-radius:8px;overflow:hidden">
    <tr style="background:#f8fafc">
      <th align="left" style="padding:8px 10px;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#64748b">Item</th>
      <th style="padding:8px 10px;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#64748b">Qty</th>
      ${showPrice ? `<th align="right" style="padding:8px 10px;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#64748b">Price</th>
      <th align="right" style="padding:8px 10px;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#64748b">Total</th>` : ""}
    </tr>${rows}
  </table>`;
}

function totalsTable(order: OrderSummary) {
  const lines: [string, string][] = [["Subtotal", money(order.subtotal)]];
  if (order.discount > 0) lines.push([`Discount${order.couponCode ? ` (${order.couponCode})` : ""}`, `-${money(order.discount)}`]);
  lines.push([`Delivery — ${order.delivery.label}`, money(order.delivery.charge)]);
  const rows = lines
    .map(
      ([label, value]) =>
        `<tr><td style="padding:3px 0;font-size:12.5px;color:#64748b">${esc(label)}</td><td style="padding:3px 0;font-size:12.5px;color:#475569;text-align:right">${esc(value)}</td></tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px">
    ${rows}
    <tr>
      <td style="padding:8px 0 0;border-top:1px solid #e2e8f0;font-size:14px;font-weight:800;color:#0b1a2a">Total</td>
      <td style="padding:8px 0 0;border-top:1px solid #e2e8f0;font-size:14px;font-weight:800;color:#0b1a2a;text-align:right">${esc(money(order.total))}</td>
    </tr>
  </table>`;
}

function orderRows(order: OrderSummary): [string, string][] {
  return [
    ["Order", order.orderNumber],
    ["Placed", dhakaTime(order.createdAt)],
    ["Payment", `${order.payment.label} · ${order.payment.status}${order.payment.trxId ? ` · ${order.payment.trxId}` : ""}`],
    ["Delivery", `${order.delivery.label}${order.delivery.eta ? ` · ${order.delivery.eta}` : ""}`],
  ];
}

export async function recordNotification(input: {
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  customer?: OrderSummary["customer"] | null;
  adminSubject: string;
  adminHtml: string;
  customerMail?: { email: string; subject: string; html: string } | null;
}): Promise<string | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const recipientsList = await getNotifyRecipients();
    const recipients = recipientsList.length ? recipientsList : [...DEFAULT_NOTIFY_EMAILS];
    const doc: NotificationDoc = {
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link ?? "",
      customer: input.customer
        ? { name: input.customer.name ?? "", email: input.customer.email ?? "", phone: input.customer.phone ?? "" }
        : null,
      adminMail: {
        subject: input.adminSubject,
        html: input.adminHtml,
        recipients,
        status: "pending",
        error: null,
        sentAt: null,
      },
      customerMail: input.customerMail
        ? { ...input.customerMail, status: "pending", error: null, sentAt: null }
        : null,
      read: false,
      createdAt: new Date(),
    };
    const result = await db.collection<NotificationDoc>(COLLECTIONS.notifications).insertOne(doc);
    return result.insertedId.toString();
  } catch (error) {
    console.error("[notifications] record", error);
    return null;
  }
}

export async function deliverNotification(id: string): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;
    const collection = db.collection<NotificationDoc>(COLLECTIONS.notifications);
    const _id = new ObjectId(id);
    const doc = await collection.findOne({ _id });
    if (!doc) return;

    const config = await getMailConfig();
    const patch: Record<string, unknown> = {};

    if (!config) {
      const reason = "SMTP is not configured yet. Add mail settings in admin → Notifications.";
      patch["adminMail.status"] = "pending_config";
      patch["adminMail.error"] = reason;
      if (doc.customerMail) {
        patch["customerMail.status"] = "pending_config";
        patch["customerMail.error"] = reason;
      }
    } else {
      const adminResult = await sendMail({
        to: doc.adminMail.recipients,
        subject: doc.adminMail.subject,
        html: doc.adminMail.html,
      });
      patch["adminMail.status"] = adminResult.ok ? "sent" : "failed";
      patch["adminMail.error"] = adminResult.ok ? null : adminResult.error ?? "Send failed.";
      patch["adminMail.sentAt"] = adminResult.ok ? new Date() : null;

      if (doc.customerMail) {
        const customerResult = await sendMail({
          to: [doc.customerMail.email],
          subject: doc.customerMail.subject,
          html: doc.customerMail.html,
        });
        patch["customerMail.status"] = customerResult.ok ? "sent" : "failed";
        patch["customerMail.error"] = customerResult.ok ? null : customerResult.error ?? "Send failed.";
        patch["customerMail.sentAt"] = customerResult.ok ? new Date() : null;
      }
    }

    await collection.updateOne({ _id }, { $set: patch });
  } catch (error) {
    console.error("[notifications] deliver", error);
  }
}

/** One sign-in alert per account per window — repeated logins must not flood the inbox. */
const LOGIN_ALERT_WINDOW_MS = 6 * 60 * 60 * 1000;

export async function notifyLogin(user: { name: string; email: string; phone: string; role: string }, ip: string) {
  const message = `${user.email} signed in as ${user.role}.`;
  try {
    const db = await getDb();
    if (db) {
      const recent = await db.collection<NotificationDoc>(COLLECTIONS.notifications).findOne({
        type: "login",
        message,
        createdAt: { $gt: new Date(Date.now() - LOGIN_ALERT_WINDOW_MS) },
      });
      if (recent) return null;
    }
  } catch {
    // Dedupe check failed — fall through and record the alert.
  }
  return recordNotification({
    type: "login",
    title: `Sign-in: ${user.name || user.email}`,
    message,
    link: "/admin/customers",
    adminSubject: `[DigitalMart] Sign-in — ${user.name || user.email}`,
    adminHtml: emailLayout({
      heading: "Customer sign-in",
      intro: "An account signed in to the storefront.",
      rows: [
        ["Name", user.name],
        ["Email", user.email],
        ["Mobile", user.phone],
        ["Role", user.role],
        ["Time", dhakaTime()],
        ["IP", ip],
      ],
    }),
  });
}

export async function notifySecurityAlert(input: {
  title: string;
  intro: string;
  ip: string;
  email?: string;
  location?: string;
  failures: number;
  action: string;
}) {
  const id = await recordNotification({
    type: "security",
    title: input.title,
    message: `${input.intro} IP ${input.ip} · ${input.failures} failed attempts · ${input.action}.`,
    link: "/admin/security",
    adminSubject: `[DigitalMart] Security alert — ${input.title}`,
    adminHtml: emailLayout({
      heading: input.title,
      intro: input.intro,
      rows: [
        ["IP address", input.ip],
        ["Location", input.location || "Unknown"],
        ["Email tried", input.email || "—"],
        ["Failed attempts (last 15 min)", String(input.failures)],
        ["Action taken", input.action],
        ["Time", dhakaTime()],
      ],
      footerNote: "Review recent events and blocked IPs in admin → Security.",
    }),
  });
  if (id) await deliverNotification(id);
  return id;
}

export async function notifyRegistration(user: { name: string; email: string; phone: string }) {  return recordNotification({
    type: "register",
    title: `New account: ${user.name}`,
    message: `${user.email} created a new customer account.`,
    link: "/admin/customers",
    customer: { name: user.name, email: user.email, phone: user.phone },
    adminSubject: `[DigitalMart] New customer account — ${user.name}`,
    adminHtml: emailLayout({
      heading: "New customer account",
      intro: "A visitor created a new customer account on the storefront.",
      rows: [
        ["Name", user.name],
        ["Email", user.email],
        ["Mobile", user.phone],
        ["Time", dhakaTime()],
      ],
    }),
    customerMail: {
      email: user.email,
      subject: `Welcome to DigitalMart BD, ${user.name}`,
      html: emailLayout({
        heading: `Welcome, ${user.name}`,
        intro: "Your DigitalMart BD account is ready. Track orders, save delivery details and check out faster next time.",
        rows: [
          ["Account", user.email],
          ["Hotline", "01709-867815"],
          ["Store hours", "Wed–Mon, 11:00–20:00"],
        ],
        ctaLabel: "Visit your account",
        ctaHref: `${siteUrl()}/account`,
        footerNote: "You received this email because an account was created with your address on DigitalMart BD.",
      }),
    },
  });
}

export async function notifyPasswordReset(
  user: { name: string; email: string; phone: string },
  resetUrl: string
) {
  return recordNotification({
    type: "password-reset",
    title: `Password reset: ${user.name || user.email}`,
    message: `${user.email} requested a password reset. The link expires in 60 minutes.`,
    link: "/admin/customers",
    customer: { name: user.name, email: user.email, phone: user.phone },
    adminSubject: `[DigitalMart] Password reset requested — ${user.name || user.email}`,
    adminHtml: emailLayout({
      heading: "Password reset requested",
      intro: "Someone requested a password reset from the storefront sign-in page.",
      rows: [
        ["Name", user.name],
        ["Email", user.email],
        ["Mobile", user.phone],
        ["Time", dhakaTime()],
        ["Reset link", resetUrl],
      ],
      footerNote: "If the customer did not request this, no action is needed — the link expires on its own.",
    }),
    customerMail: {
      email: user.email,
      subject: "Reset your DigitalMart BD password",
      html: emailLayout({
        heading: "Choose a new password",
        intro: `Hi ${user.name || "there"}, we received a request to reset the password for your DigitalMart BD account. The link below works once and expires in 60 minutes.`,
        rows: [
          ["Account", user.email],
          ["Hotline", "01709-867815"],
        ],
        ctaLabel: "Reset my password",
        ctaHref: resetUrl,
        footerNote: "If you did not request a password reset, you can safely ignore this email — your current password stays active.",
      }),
    },
  });
}

export async function notifyNewOrder(order: OrderSummary) {
  return recordNotification({
    type: "order",
    title: `New order ${order.orderNumber}`,
    message: `${order.customer.name} · ${order.items.length} item(s) · ${money(order.total)} · ${order.payment.label}`,
    link: `/admin/orders?q=${encodeURIComponent(order.orderNumber)}`,
    customer: order.customer,
    adminSubject: `[DigitalMart] New order ${order.orderNumber} — ${money(order.total)}`,
    adminHtml: emailLayout({
      heading: `New order ${order.orderNumber}`,
      intro: "A new order was placed on the storefront.",
      rows: [
        ...orderRows(order),
        ["Customer", `${order.customer.name} · ${order.customer.phone}`],
        ["Address", [order.customer.address, order.customer.area, order.customer.city].filter(Boolean).join(", ")],
      ],
      body: `${itemsTable(order)}${totalsTable(order)}`,
    }),
    customerMail: order.customer.email
      ? {
          email: order.customer.email,
          subject: `Order ${order.orderNumber} received — DigitalMart BD`,
          html: emailLayout({
            heading: `Thanks for your order, ${order.customer.name}`,
            intro: `We have received order ${order.orderNumber} and our team will call you shortly to confirm it.`,
            rows: orderRows(order),
            body: `${itemsTable(order)}${totalsTable(order)}`,
            ctaLabel: "View your orders",
            ctaHref: `${siteUrl()}/account/orders`,
            footerNote: "Questions about this order? Call our hotline 01709-867815 and quote your order number.",
          }),
        }
      : null,
  });
}

export async function notifyOrderStatusChange(
  order: OrderSummary,
  previousStatus: string,
  nextStatus: string,
  actor: string,
  note: string
) {
  const label = nextStatus.replace(/-/g, " ").replace(/^\w/, (char) => char.toUpperCase());
  return recordNotification({
    type: "order-status",
    title: `Order ${order.orderNumber}: ${label}`,
    message: `${order.customer.name} · ${previousStatus} → ${nextStatus}${note ? ` · ${note}` : ""}`,
    link: `/admin/orders?q=${encodeURIComponent(order.orderNumber)}`,
    customer: order.customer,
    adminSubject: `[DigitalMart] Order ${order.orderNumber} moved to ${label}`,
    adminHtml: emailLayout({
      heading: `Order ${order.orderNumber} — ${label}`,
      intro: `The order status changed from ${previousStatus} to ${nextStatus}.`,
      rows: [
        ["Order", order.orderNumber],
        ["Customer", `${order.customer.name} · ${order.customer.phone}`],
        ["Updated by", actor],
        ["Time", dhakaTime()],
        ...(note ? ([["Note", note]] as [string, string][]) : []),
      ],
      body: itemsTable(order, false),
    }),
    customerMail: order.customer.email
      ? {
          email: order.customer.email,
          subject: `Order ${order.orderNumber} update: ${label} — DigitalMart BD`,
          html: emailLayout({
            heading: `Your order is now ${label.toLowerCase()}`,
            intro: `Hello ${order.customer.name}, order ${order.orderNumber} has moved to "${label}".${note ? ` Note from our team: ${note}` : ""}`,
            rows: [
              ["Order", order.orderNumber],
              ["Status", label],
              ["Payment", `${order.payment.label} · ${order.payment.status}`],
              ["Updated", dhakaTime()],
            ],
            body: itemsTable(order, false),
            ctaLabel: "Track your order",
            ctaHref: `${siteUrl()}/account/orders`,
          }),
        }
      : null,
  });
}

export async function notifyReview(input: {
  productName: string;
  productSlug: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  email?: string;
}) {
  return recordNotification({
    type: "review",
    title: `New review: ${input.productName}`,
    message: `${input.author} rated ${input.rating}/5 — "${input.title || input.body.slice(0, 80)}"`,
    link: "/admin/content/reviews",
    adminSubject: `[DigitalMart] New product review — ${input.productName}`,
    adminHtml: emailLayout({
      heading: "New product review",
      intro: "A customer submitted a review. Approve it from admin → Product reviews.",
      rows: [
        ["Product", input.productName],
        ["Author", input.author],
        ["Rating", `${input.rating} / 5`],
        ["Title", input.title || "—"],
        ["Time", dhakaTime()],
      ],
      body: `<p style="margin:12px 0 0;padding:12px 14px;background:#f8fafc;border-left:3px solid #ef4a23;font-size:13px;line-height:1.65;color:#334155">${esc(input.body)}</p>`,
      ctaLabel: "Review in admin",
      ctaHref: `${siteUrl()}/admin/content/reviews`,
    }),
    customerMail: input.email
      ? {
          email: input.email,
          subject: `Thanks for reviewing ${input.productName} — DigitalMart BD`,
          html: emailLayout({
            heading: `Thanks for your review, ${input.author}`,
            intro:
              "We have received your product review. Our team checks every review before it appears on the storefront, and we will email you once it is published.",
            rows: [
              ["Product", input.productName],
              ["Rating", `${input.rating} / 5`],
              ["Title", input.title || "—"],
              ["Received", dhakaTime()],
            ],
            ctaLabel: "View the product",
            ctaHref: productUrl(input.productSlug),
          }),
        }
      : null,
  });
}

export async function notifyQuestion(input: {
  productName: string;
  productSlug: string;
  author: string;
  question: string;
  email?: string;
}) {
  return recordNotification({
    type: "question",
    title: `New question: ${input.productName}`,
    message: `${input.author} asked: "${input.question.slice(0, 90)}"`,
    link: "/admin/content/questions",
    adminSubject: `[DigitalMart] New customer question — ${input.productName}`,
    adminHtml: emailLayout({
      heading: "New customer question",
      intro: "A customer asked a question about a product. Answer it from admin → Customer questions.",
      rows: [
        ["Product", input.productName],
        ["Author", input.author],
        ["Time", dhakaTime()],
      ],
      body: `<p style="margin:12px 0 0;padding:12px 14px;background:#f8fafc;border-left:3px solid #ef4a23;font-size:13px;line-height:1.65;color:#334155">${esc(input.question)}</p>`,
      ctaLabel: "Answer in admin",
      ctaHref: `${siteUrl()}/admin/content/questions`,
    }),
    customerMail: input.email
      ? {
          email: input.email,
          subject: `We received your question — ${input.productName}`,
          html: emailLayout({
            heading: `Thanks, ${input.author}`,
            intro:
              "Your question has reached our team. We answer product questions within one working day and will email you as soon as the answer is published.",
            rows: [
              ["Product", input.productName],
              ["Question", input.question],
              ["Received", dhakaTime()],
            ],
            ctaLabel: "View the product",
            ctaHref: productUrl(input.productSlug),
          }),
        }
      : null,
  });
}

export async function emailReviewApproved(input: {
  email: string;
  author: string;
  productName: string;
  productSlug: string;
  rating: number;
  title: string;
}) {
  return sendMail({
    to: [input.email],
    subject: `Your review is live — ${input.productName}`,
    html: emailLayout({
      heading: "Your review is published",
      intro: `Thanks for sharing your experience, ${input.author}. Your review is now live on the product page.`,
      rows: [
        ["Product", input.productName],
        ["Rating", `${input.rating} / 5`],
        ["Title", input.title || "—"],
      ],
      ctaLabel: "See it on the storefront",
      ctaHref: productUrl(input.productSlug),
    }),
  });
}

export async function emailQuestionAnswered(input: {
  email: string;
  author: string;
  productName: string;
  productSlug: string;
  question: string;
  answer: string;
}) {
  return sendMail({
    to: [input.email],
    subject: `Answer to your question — ${input.productName}`,
    html: emailLayout({
      heading: `Your question has an answer, ${input.author}`,
      intro: `Our team answered your question about ${input.productName}.`,
      body: `<p style="margin:12px 0 0;padding:12px 14px;background:#f8fafc;border-left:3px solid #94a3b8;font-size:13px;line-height:1.6;color:#475569"><strong>You asked:</strong> ${esc(input.question)}</p>
        <p style="margin:10px 0 0;padding:12px 14px;background:#fff7ed;border-left:3px solid #ef4a23;font-size:13px;line-height:1.6;color:#334155"><strong>Our answer:</strong> ${esc(input.answer)}</p>`,
      ctaLabel: "View the product",
      ctaHref: productUrl(input.productSlug),
    }),
  });
}

export async function notifyContact(input: {
  name: string;
  phone: string;
  email: string;
  topic: string;
  orderId: string;
  message: string;
}) {
  return recordNotification({
    type: "contact",
    title: `Website enquiry: ${input.name}`,
    message: `${input.topic}${input.orderId ? ` · ${input.orderId}` : ""} — "${input.message.slice(0, 90)}"`,
    link: `/admin/customers`,
    customer: { name: input.name, email: input.email, phone: input.phone },
    adminSubject: `[DigitalMart] Website enquiry — ${input.topic}`,
    adminHtml: emailLayout({
      heading: "New website enquiry",
      intro: "A visitor submitted the contact form on the storefront.",
      rows: [
        ["Name", input.name],
        ["Mobile", input.phone],
        ["Email", input.email || "—"],
        ["Topic", input.topic],
        ["Order ID", input.orderId || "—"],
        ["Time", dhakaTime()],
      ],
      body: `<p style="margin:12px 0 0;padding:12px 14px;background:#f8fafc;border-left:3px solid #ef4a23;font-size:13px;line-height:1.65;color:#334155">${esc(input.message)}</p>`,
      footerNote: "Reply to this enquiry from the support inbox or call the customer directly.",
    }),
    customerMail: input.email
      ? {
          email: input.email,
          subject: `We received your message — DigitalMart BD`,
          html: emailLayout({
            heading: `Thanks, ${input.name}`,
            intro:
              "Your message reached our support team. We reply to website enquiries within two working hours during store hours (Wed–Mon, 11:00–20:00).",
            rows: [
              ["Topic", input.topic],
              ["Order ID", input.orderId || "—"],
              ["Received", dhakaTime()],
            ],
            footerNote: "Need a faster reply? Call our hotline 01709-867815 or message us on WhatsApp.",
          }),
        }
      : null,
  });
}

export async function listNotifications(options: { limit?: number; unreadOnly?: boolean; type?: string } = {}) {
  const db = await getDb();
  if (!db) return { notifications: [], unread: 0, total: 0 };
  const collection = db.collection<NotificationDoc>(COLLECTIONS.notifications);
  const filter: Record<string, unknown> = {};
  if (options.unreadOnly) filter.read = false;
  if (options.type && options.type !== "all") filter.type = options.type;
  const limit = Math.min(Math.max(options.limit ?? 60, 1), 200);
  const [docs, unread, total] = await Promise.all([
    collection.find(filter).sort({ createdAt: -1 }).limit(limit).toArray(),
    collection.countDocuments({ read: false }),
    collection.countDocuments({}),
  ]);
  return {
    notifications: docs.map((doc) => ({
      id: doc._id ? doc._id.toString() : "",
      type: doc.type,
      title: doc.title,
      message: doc.message,
      link: doc.link,
      customer: doc.customer,
      read: doc.read,
      createdAt: new Date(doc.createdAt).toISOString(),
      adminMail: {
        status: doc.adminMail.status,
        recipients: doc.adminMail.recipients,
        error: doc.adminMail.error,
        sentAt: doc.adminMail.sentAt ? new Date(doc.adminMail.sentAt).toISOString() : null,
      },
      customerMail: doc.customerMail
        ? {
            status: doc.customerMail.status,
            email: doc.customerMail.email,
            error: doc.customerMail.error,
            sentAt: doc.customerMail.sentAt ? new Date(doc.customerMail.sentAt).toISOString() : null,
          }
        : null,
    })),
    unread,
    total,
  };
}

export async function markNotificationsRead(input: { ids?: string[]; all?: boolean }) {
  const db = await getDb();
  if (!db) return 0;
  const collection = db.collection<NotificationDoc>(COLLECTIONS.notifications);
  if (input.all) {
    const result = await collection.updateMany({ read: false }, { $set: { read: true } });
    return result.modifiedCount;
  }
  const ids = (input.ids ?? [])
    .filter((id) => /^[a-f0-9]{24}$/i.test(id))
    .map((id) => new ObjectId(id));
  if (!ids.length) return 0;
  const result = await collection.updateMany({ _id: { $in: ids } }, { $set: { read: true } });
  return result.modifiedCount;
}

export async function resendNotification(id: string): Promise<boolean> {
  const db = await getDb();
  if (!db || !/^[a-f0-9]{24}$/i.test(id)) return false;
  const collection = db.collection<NotificationDoc>(COLLECTIONS.notifications);
  const doc = await collection.findOne({ _id: new ObjectId(id) });
  if (!doc) return false;
  const patch: Record<string, unknown> = {
    "adminMail.status": "pending",
    "adminMail.error": null,
  };
  if (doc.customerMail) {
    patch["customerMail.status"] = "pending";
    patch["customerMail.error"] = null;
  }
  await collection.updateOne({ _id: doc._id }, { $set: patch });
  await deliverNotification(id);
  return true;
}

export async function unreadNotificationCount(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  return db.collection(COLLECTIONS.notifications).countDocuments({ read: false });
}

/** Keep only the newest sign-in alert per account per Dhaka day; remove the older duplicates. */
export async function pruneDuplicateLogins(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const collection = db.collection<NotificationDoc>(COLLECTIONS.notifications);
  const docs = await collection
    .find({ type: "login" })
    .sort({ createdAt: -1 })
    .project({ message: 1, createdAt: 1 })
    .limit(500)
    .toArray();
  const day = (value: Date) => new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const seen = new Set<string>();
  const remove: ObjectId[] = [];
  for (const doc of docs) {
    const key = `${doc.message.toLowerCase()}|${day(new Date(doc.createdAt))}`;
    if (seen.has(key)) {
      if (doc._id) remove.push(doc._id);
    } else {
      seen.add(key);
    }
  }
  if (remove.length) await collection.deleteMany({ _id: { $in: remove } });
  return remove.length;
}
