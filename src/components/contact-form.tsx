"use client";

import { useState } from "react";
import { Mail, MessageCircle, Phone, Send } from "lucide-react";
import { brand } from "@/lib/brand";

type Errors = Partial<Record<"name" | "phone" | "email" | "message", string>>;

const topics = [
  "Order status",
  "Product availability",
  "Warranty or service",
  "Return or refund",
  "Corporate / bulk order",
  "Something else",
];

export function ContactForm() {
  const [values, setValues] = useState({
    name: "",
    phone: "",
    email: "",
    topic: topics[0],
    orderId: "",
    message: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [ready, setReady] = useState(false);

  function update(key: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setReady(false);
  }

  function validate() {
    const next: Errors = {};
    if (values.name.trim().length < 2) next.name = "Please enter your full name.";
    if (!/^01[3-9]\d{8}$/.test(values.phone.trim())) next.phone = "Enter a valid 11-digit Bangladeshi mobile number.";
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) {
      next.email = "This email address looks incorrect.";
    }
    if (values.message.trim().length < 10) next.message = "Please describe your query in at least 10 characters.";
    return next;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const subject = `[${values.topic}] Website enquiry from ${values.name}`;
    const body = [
      `Name: ${values.name}`,
      `Mobile: ${values.phone}`,
      values.email ? `Email: ${values.email}` : "",
      values.orderId ? `Order ID: ${values.orderId}` : "",
      `Topic: ${values.topic}`,
      "",
      values.message,
    ]
      .filter(Boolean)
      .join("\n");

    window.location.href = `mailto:${brand.supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setReady(true);
  }

  if (ready) {
    return (
      <div className="surface flex flex-col items-start gap-4 p-6 sm:p-8">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-success-500/10 text-success-500">
          <Mail size={22} />
        </div>
        <div>
          <h2 className="font-display text-[19px] font-bold text-ink-900">Your message is ready to send</h2>
          <p className="mt-1.5 max-w-lg text-[13px] leading-relaxed text-ink-500">
            We opened your email app with the message pre-filled. If nothing happened, use one of the
            direct channels below — that&apos;s the fastest way to reach our team.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={brand.supportPhoneHref} className="btn btn-primary">
            <Phone size={15} /> Call {brand.supportPhone}
          </a>
          <a
            href={brand.whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost"
          >
            <MessageCircle size={15} /> WhatsApp us
          </a>
          <button type="button" onClick={() => setReady(false)} className="btn btn-ghost">
            Edit message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="surface p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-semibold text-ink-700">Full name *</span>
          <input
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            className="field"
            placeholder="Rafiq Islam"
            autoComplete="name"
          />
          {errors.name && <span className="mt-1 block text-[11px] text-deal-600">{errors.name}</span>}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-semibold text-ink-700">Mobile number *</span>
          <input
            value={values.phone}
            onChange={(event) => update("phone", event.target.value)}
            className="field"
            placeholder="01XXXXXXXXX"
            inputMode="tel"
            autoComplete="tel"
          />
          {errors.phone && <span className="mt-1 block text-[11px] text-deal-600">{errors.phone}</span>}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-semibold text-ink-700">Email (optional)</span>
          <input
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            className="field"
            placeholder="you@example.com"
            type="email"
            autoComplete="email"
          />
          {errors.email && <span className="mt-1 block text-[11px] text-deal-600">{errors.email}</span>}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-semibold text-ink-700">Topic</span>
          <select
            value={values.topic}
            onChange={(event) => update("topic", event.target.value)}
            className="field"
          >
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11.5px] font-semibold text-ink-700">Order ID (optional)</span>
          <input
            value={values.orderId}
            onChange={(event) => update("orderId", event.target.value)}
            className="field"
            placeholder="DM-20260101-1234"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11.5px] font-semibold text-ink-700">How can we help? *</span>
          <textarea
            value={values.message}
            onChange={(event) => update("message", event.target.value)}
            className="field min-h-32 resize-y"
            placeholder="Tell us about your order, product or service question…"
          />
          {errors.message && <span className="mt-1 block text-[11px] text-deal-600">{errors.message}</span>}
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-ink-400">
          Average first reply: under 2 working hours.
        </p>
        <button type="submit" className="btn btn-primary">
          <Send size={15} /> Prepare message
        </button>
      </div>
    </form>
  );
}
