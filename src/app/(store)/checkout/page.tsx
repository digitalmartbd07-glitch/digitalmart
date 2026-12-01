"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CreditCard, Info, Lock, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { useStore } from "@/components/store-provider";
import { useAuth } from "@/components/auth-provider";
import { useSiteSettings } from "@/components/site-settings-provider";
import { apiFetch } from "@/lib/api-client";
import { brand } from "@/lib/brand";
import { formatBDT, paymentMethods } from "@/lib/data";
import { fbTrack } from "@/lib/facebook-pixel";
import { gaTrack } from "@/lib/google-analytics";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<"name" | "phone" | "address" | "city" | "trx", string>>;

type CouponInfo = { code: string; label: string; discount: number; freeShipping: boolean };

export default function CheckoutPage() {
  const router = useRouter();
  const { mounted, cartLines, cartSubtotal, clearCart, notify } = useStore();
  const { user, loading: authLoading } = useAuth();
  const { settings } = useSiteSettings();
  const storeDelivery = settings.store.delivery;
  const deliveryChoices = useMemo(
    () => [
      { id: "inside-dhaka", label: "Inside Dhaka metro", eta: "24–48 hours", charge: storeDelivery.dhaka },
      { id: "outside-dhaka", label: "Outside Dhaka", eta: "3–5 working days", charge: storeDelivery.outside },
      { id: "express", label: "Express delivery", eta: "Same day (Dhaka)", charge: storeDelivery.express },
    ],
    [storeDelivery]
  );
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    city: "Dhaka",
    area: "",
    note: "",
  });
  const [delivery, setDelivery] = useState("inside-dhaka");
  const [payment, setPayment] = useState("cod");
  const [trxId, setTrxId] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponInfo, setCouponInfo] = useState<CouponInfo | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const checkoutTracked = useRef(false);

  useEffect(() => {
    if (checkoutTracked.current || !mounted || cartLines.length === 0) return;
    checkoutTracked.current = true;
    fbTrack("InitiateCheckout", {
      content_ids: cartLines.map((line) => line.product.slug),
      num_items: cartLines.reduce((sum, line) => sum + line.qty, 0),
      value: cartSubtotal,
      currency: "BDT",
    });
    gaTrack("begin_checkout", {
      currency: "BDT",
      value: cartSubtotal,
      items: cartLines.map((line) => ({
        item_id: line.product.slug,
        item_name: line.product.name,
        item_category: line.product.category,
        price: line.product.price,
        quantity: line.qty,
      })),
    });
  }, [mounted, cartLines, cartSubtotal]);

  useEffect(() => {
    const stored = window.localStorage.getItem("dm_coupon");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only storage must be read after hydration
    if (stored) setCouponCode(stored);
  }, []);

  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill saved delivery details after the session resolves
    setForm((previous) => ({
      ...previous,
      name: previous.name || user.name,
      phone: previous.phone || user.phone,
      email: previous.email || user.email,
      address: previous.address || user.address || "",
      city: previous.city === "Dhaka" && user.city ? user.city : previous.city,
      area: previous.area || user.area || "",
    }));
  }, [user]);

  useEffect(() => {
    const builderNote = window.localStorage.getItem("dm_builder_note");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- builder requirements arrive after hydration
    if (builderNote) setForm((previous) => (previous.note ? previous : { ...previous, note: builderNote }));
  }, []);

  useEffect(() => {
    if (!couponCode || cartSubtotal <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear stale discount when the cart changes
      setCouponInfo(null);
      return;
    }
    let active = true;
    apiFetch<{ coupon: CouponInfo }>("/api/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
    })
      .then((body) => {
        if (active) setCouponInfo(body.coupon);
      })
      .catch(() => {
        if (!active) return;
        setCouponInfo(null);
        setCouponCode(null);
        window.localStorage.removeItem("dm_coupon");
        notify("Coupon removed — it is no longer valid for this cart");
      });
    return () => {
      active = false;
    };
  }, [couponCode, cartSubtotal, notify]);

  const discount = couponInfo?.discount ?? 0;

  const deliveryCharge = useMemo(() => {
    if (couponInfo?.freeShipping) return 0;
    return deliveryChoices.find((option) => option.id === delivery)?.charge ?? storeDelivery.dhaka;
  }, [couponInfo, delivery, deliveryChoices, storeDelivery.dhaka]);

  const total = Math.max(0, cartSubtotal - discount) + deliveryCharge;
  const manualPayment = payment !== "cod" && payment !== "card";
  const paymentLabel = paymentMethods.find((method) => method.id === payment)?.label ?? "Cash on Delivery";

  const setField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const next: Errors = {};
    if (form.name.trim().length < 3) next.name = "Please enter your full name.";
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) next.phone = "Enter a valid 11-digit mobile number (e.g. 01712345678).";
    if (form.address.trim().length < 10) next.address = "Please enter a complete delivery address.";
    if (form.city.trim().length < 2) next.city = "Please enter your city or district.";
    if (manualPayment && trxId.trim().length < 6) next.trx = "Enter the transaction ID from your payment SMS.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) {
      notify("Please fix the highlighted fields");
      return;
    }
    if (cartLines.length === 0) return;
    setSubmitting(true);
    try {
      const result = await apiFetch<{
        orderNumber: string;
        total: number;
        status: string;
        paymentStatus: string;
      }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          items: cartLines.map(({ product, qty }) => ({ slug: product.slug, qty })),
          customer: {
            ...form,
            email: form.email || user?.email || "",
          },
          delivery,
          payment,
          couponCode: couponInfo?.code ?? undefined,
          trxId: manualPayment ? trxId : undefined,
        }),
      });
      window.sessionStorage.setItem(
        "dm_last_order",
        JSON.stringify({
          id: result.orderNumber,
          orderNumber: result.orderNumber,
          customer: {
            ...form,
            email: form.email || user?.email || "",
          },
          items: cartLines.map(({ product, qty }) => ({
            slug: product.slug,
            productId: product.id,
            name: product.name,
            price: product.price,
            qty,
            image: product.images[0],
          })),
          subtotal: cartSubtotal,
          discount,
          couponCode: couponInfo?.code ?? null,
          delivery: {
            id: delivery,
            label: deliveryChoices.find((option) => option.id === delivery)?.label ?? delivery,
            eta: deliveryChoices.find((option) => option.id === delivery)?.eta ?? "",
            charge: deliveryCharge,
          },
          payment: {
            method: payment,
            label: paymentLabel,
            trxId: manualPayment ? trxId : null,
            status: manualPayment ? "verifying" : "unpaid",
          },
          total,
          status: "pending",
          adminNote: "",
          statusHistory: [{ status: "pending", note: "Order placed", at: new Date().toISOString(), by: "customer" }],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      );
      window.localStorage.removeItem("dm_coupon");
      window.localStorage.removeItem("dm_builder_note");
      clearCart();
      router.push(`/checkout/success?order=${encodeURIComponent(result.orderNumber)}`);
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Could not place the order.";
      if (/sign in/i.test(message)) {
        notify("Please sign in to place your order.");
        router.push("/login?next=/checkout");
        return;
      }
      notify(message);
      setSubmitting(false);
    }
  };

  if (!mounted || authLoading) {
    return (
      <div className="container-page py-6">
        <div className="h-8 w-48 animate-pulse rounded bg-ink-100" />
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="h-[520px] animate-pulse rounded-2xl bg-ink-100" />
          <div className="h-80 animate-pulse rounded-2xl bg-ink-100" />
        </div>
      </div>
    );
  }

  if (cartLines.length === 0) {
    return (
      <div className="container-page py-4 lg:py-6">
        <Breadcrumbs items={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-20 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-500">
            <ShoppingBag size={28} />
          </span>
          <p className="mt-4 font-display text-xl font-bold text-ink-900">Nothing to check out yet</p>
          <p className="mt-1 text-[12px] text-ink-500">Add a product to your cart first, then come back here.</p>
          <Link href="/products" className="btn btn-primary mt-4">
            Browse products <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-page py-4 lg:py-6">
        <Breadcrumbs items={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-brand-100 bg-white px-6 py-14 text-center">
            <div className="auth-orb pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-100/70 blur-2xl" />
            <span className="relative grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-600 ring-8 ring-brand-50/60">
              <Lock size={26} />
            </span>
            <p className="mt-4 font-display text-xl font-bold text-ink-900">Sign in to place your order</p>
            <p className="mt-1 max-w-md text-[12px] leading-relaxed text-ink-500">
              Orders now belong to an account, so you can track delivery, download invoices and collect reward points.
              Your cart stays saved while you sign in.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href="/login?next=/checkout" className="btn btn-primary">
                Sign in to continue <ArrowRight size={14} />
              </Link>
              <Link href="/register?next=/checkout" className="btn btn-ghost">
                Create an account
              </Link>
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[10px] font-semibold text-amber-700">
              <Sparkles size={11} /> Every account starts at Silver and upgrades automatically
            </p>
          </div>
          <aside className="rounded-2xl border border-ink-100 bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Waiting in your cart</p>
            <p className="mt-2 font-display text-[24px] font-extrabold text-ink-900">{formatBDT(cartSubtotal)}</p>
            <p className="text-[11px] text-ink-500">
              {cartLines.length} product{cartLines.length === 1 ? "" : "s"} ready for checkout
            </p>
            <ul className="mt-3 space-y-2 border-t border-ink-50 pt-3">
              {cartLines.slice(0, 3).map(({ product, qty }) => (
                <li key={product.id} className="flex items-center gap-2 text-[11px]">
                  <span className="relative h-9 w-9 overflow-hidden rounded-lg border border-ink-100">
                    <Image src={product.images[0]} alt={product.name} fill sizes="36px" className="object-contain p-1" />
                  </span>
                  <span className="flex-1 truncate font-semibold text-ink-700">{product.name}</span>
                  <span className="text-ink-400">×{qty}</span>
                </li>
              ))}
            </ul>
            <Link href="/cart" className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-600 hover:underline">
              Edit cart <ArrowRight size={11} />
            </Link>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-4 lg:py-6">
      <Breadcrumbs items={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">Checkout</h1>
          <p className="mt-1 text-[12px] text-ink-500">Cash on delivery available nationwide. Signed in as {user.name}.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10.5px] font-semibold text-emerald-700">
          <Lock size={12} /> Secure checkout
        </span>
      </div>

      <form onSubmit={submit} className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          <section className="rounded-2xl border border-ink-100 bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-[10px] font-bold text-white">1</span>
              <h2 className="font-display text-[14px] font-bold text-ink-900">Contact information</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                  Full name *
                </label>
                <input id="name" value={form.name} onChange={(event) => setField("name", event.target.value)} placeholder="e.g. Rahim Ahmed" className={cn("field", errors.name && "border-deal-500")} />
                {errors.name && <p className="mt-1 text-[10px] text-deal-500">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="phone" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                  Mobile number *
                </label>
                <input id="phone" inputMode="numeric" value={form.phone} onChange={(event) => setField("phone", event.target.value)} placeholder="01XXXXXXXXX" className={cn("field", errors.phone && "border-deal-500")} />
                {errors.phone && <p className="mt-1 text-[10px] text-deal-500">{errors.phone}</p>}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="email" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                  Email (optional — for invoice)
                </label>
                <input id="email" type="email" value={form.email} onChange={(event) => setField("email", event.target.value)} placeholder="you@example.com" className="field" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-ink-100 bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-[10px] font-bold text-white">2</span>
              <h2 className="font-display text-[14px] font-bold text-ink-900">Delivery address</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="address" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                  Full address *
                </label>
                <textarea id="address" rows={3} value={form.address} onChange={(event) => setField("address", event.target.value)} placeholder="House / flat, road, area, landmark" className={cn("field resize-none", errors.address && "border-deal-500")} />
                {errors.address && <p className="mt-1 text-[10px] text-deal-500">{errors.address}</p>}
              </div>
              <div>
                <label htmlFor="city" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                  City / district *
                </label>
                <input id="city" value={form.city} onChange={(event) => setField("city", event.target.value)} className={cn("field", errors.city && "border-deal-500")} />
                {errors.city && <p className="mt-1 text-[10px] text-deal-500">{errors.city}</p>}
              </div>
              <div>
                <label htmlFor="area" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                  Area / thana
                </label>
                <input id="area" value={form.area} onChange={(event) => setField("area", event.target.value)} placeholder="e.g. Mirpur 10" className="field" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="note" className="mb-1 block text-[10.5px] font-semibold text-ink-500">
                  Delivery note (optional)
                </label>
                <input id="note" value={form.note} onChange={(event) => setField("note", event.target.value)} placeholder="Call before delivery" className="field" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-ink-100 bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-[10px] font-bold text-white">3</span>
              <h2 className="font-display text-[14px] font-bold text-ink-900">Delivery method</h2>
            </div>
            <div className="grid gap-2">
              {deliveryChoices.map((option) => {
                const charge = couponInfo?.freeShipping ? 0 : option.charge;
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition",
                      delivery === option.id ? "border-brand-500 bg-brand-50/40" : "border-ink-200 hover:border-ink-300"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <input type="radio" name="delivery" value={option.id} checked={delivery === option.id} onChange={() => setDelivery(option.id)} className="h-3.5 w-3.5 accent-brand-600" />
                      <span>
                        <span className="block text-[12px] font-bold text-ink-800">{option.label}</span>
                        <span className="block text-[10px] text-ink-400">{option.eta}</span>
                      </span>
                    </span>
                    <span className="text-[12px] font-bold text-ink-900">{charge === 0 ? "Free" : formatBDT(charge)}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-2 rounded-lg bg-ink-50 px-3 py-2 text-[10px] leading-relaxed text-ink-500">
              {storeDelivery.note}
            </p>
          </section>

          <section className="rounded-2xl border border-ink-100 bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-[10px] font-bold text-white">4</span>
              <h2 className="font-display text-[14px] font-bold text-ink-900">Payment method</h2>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {paymentMethods.map((method) => {
                const disabled = method.id === "card";
                return (
                  <label
                    key={method.id}
                    className={cn(
                      "flex items-start justify-between gap-2 rounded-xl border p-3 transition",
                      disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
                      payment === method.id ? "border-brand-500 bg-brand-50/40" : "border-ink-200 hover:border-ink-300"
                    )}
                  >
                    <span className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="payment"
                        value={method.id}
                        disabled={disabled}
                        checked={payment === method.id}
                        onChange={() => setPayment(method.id)}
                        className="mt-0.5 h-3.5 w-3.5 accent-brand-600"
                      />
                      <span>
                        <span className="flex items-center gap-1.5 text-[12px] font-bold text-ink-800">
                          {method.label}
                          {method.tag && (
                            <span className="rounded bg-ink-100 px-1 py-0.5 text-[8.5px] font-bold uppercase text-ink-500">{method.tag}</span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-snug text-ink-400">{method.note}</span>
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            {manualPayment && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
                  <Info size={13} /> Manual payment instructions
                </p>
                <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
                  <ol className="list-inside list-decimal space-y-1 text-[10.5px] leading-relaxed text-amber-800/90 sm:flex-1">
                    <li>
                      Send <span className="font-bold">{formatBDT(total)}</span> to <span className="font-bold">{brand.supportPhone}</span> (Merchant) using {paymentLabel}
                      {payment === "bkash" && " — scan the QR code with your bKash app"}.
                    </li>
                    <li>Copy the transaction ID (TrxID) from the confirmation SMS.</li>
                    <li>Paste the TrxID below and place your order.</li>
                  </ol>
                  {payment === "bkash" && (
                    <div className="shrink-0 self-center rounded-xl border border-amber-200 bg-white p-2 text-center shadow-sm">
                      <Image
                        src="/images/payment/bkash-qr.jpg"
                        alt="DigitalMart bKash merchant QR — 01709867815"
                        width={132}
                        height={176}
                        className="rounded-lg"
                      />
                      <p className="mt-1 text-[9.5px] font-bold tracking-wide text-amber-800">{brand.supportPhone}</p>
                      <p className="text-[8.5px] font-semibold uppercase tracking-wider text-amber-600/80">bKash merchant QR</p>
                    </div>
                  )}
                </div>
                <label htmlFor="trx" className="mt-2 block text-[10.5px] font-semibold text-amber-900">
                  Transaction ID *
                </label>
                <input
                  id="trx"
                  value={trxId}
                  onChange={(event) => {
                    setTrxId(event.target.value);
                    setErrors((prev) => ({ ...prev, trx: undefined }));
                  }}
                  placeholder="e.g. 8F7A2K91QP"
                  className={cn("field mt-1 h-9 text-[11.5px]", errors.trx && "border-deal-500")}
                />
                {errors.trx && <p className="mt-1 text-[10px] text-deal-500">{errors.trx}</p>}
              </div>
            )}

            {payment === "cod" && (
              <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-[10.5px] text-emerald-700">
                <Check size={13} className="mt-0.5 shrink-0" />
                Pay the courier in cash after inspecting the product. Our team will call to confirm your order.
              </p>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-[150px] lg:self-start">
          <div className="rounded-2xl border border-ink-100 bg-white p-4">
            <h2 className="font-display text-[15px] font-bold text-ink-900">Your order</h2>
            <ul className="mt-3 max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {cartLines.map(({ product, qty }) => (
                <li key={product.slug} className="flex gap-2.5">
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-ink-100">
                    <Image src={product.images[0]} alt="" fill sizes="48px" className="object-contain p-1" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold text-ink-800">{product.name}</span>
                    <span className="block text-[10px] text-ink-400">Qty {qty}</span>
                  </span>
                  <span className="text-[11px] font-bold text-ink-900">{formatBDT(product.price * qty)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-2 border-t border-ink-100 pt-3 text-[12px]">
              <div className="flex justify-between text-ink-600">
                <span>Subtotal</span>
                <span className="font-semibold text-ink-900">{formatBDT(cartSubtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Coupon ({couponInfo?.code})</span>
                  <span className="font-semibold">−{formatBDT(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-600">
                <span>Delivery</span>
                <span className="font-semibold text-ink-900">{deliveryCharge === 0 ? "Free" : formatBDT(deliveryCharge)}</span>
              </div>
              <div className="flex justify-between border-t border-ink-100 pt-2">
                <span className="font-bold text-ink-900">Total payable</span>
                <span className="font-display text-xl font-extrabold text-ink-900">{formatBDT(total)}</span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn btn-primary mt-4 w-full disabled:opacity-70">
              {submitting ? "Placing order…" : "Place order"} {!submitting && <ArrowRight size={15} />}
            </button>
            <p className="mt-2 flex items-center justify-center gap-1 text-[9.5px] text-ink-400">
              <ShieldCheck size={11} className="text-emerald-500" /> By ordering you agree to our terms & return policy.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1">
              {["bKash", "Nagad", "Rocket", "Visa", "COD"].map((label) => (
                <span key={label} className="rounded border border-ink-100 bg-ink-50 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-ink-400">
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-ink-100 bg-white p-3">
            <CreditCard size={15} className="mt-0.5 text-brand-500" />
            <p className="text-[10px] leading-relaxed text-ink-400">
              Card payments are being enabled with our gateway partner. Cash on delivery and mobile wallet verification are
              fully available today.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
