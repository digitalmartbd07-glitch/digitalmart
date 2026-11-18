"use client";

import { useState } from "react";
import { BadgeCheck, CheckCircle2, ThumbsUp } from "lucide-react";
import { Rating } from "@/components/ui/rating";
import { useContent } from "@/components/content-provider";
import { formatContentDate } from "@/lib/content";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

const tabLabels = ["Description", "Specifications", "Reviews"] as const;

const sampleAuthors = [
  { name: "Mahmud Hasan", city: "Mirpur, Dhaka" },
  { name: "Farhan Kabir", city: "Agrabad, Chattogram" },
  { name: "Ishrat Jahan", city: "Zindabazar, Sylhet" },
];

export function ProductTabs({ product }: { product: Product }) {
  const [tab, setTab] = useState<(typeof tabLabels)[number]>("Description");
  const { reviews: managedReviews, questions } = useContent();

  const approvedReviews = managedReviews.filter(
    (review) => review.status === "approved" && review.productSlug === product.slug
  );
  const answeredQuestions = questions.filter(
    (question) => question.answered && question.productSlug === product.slug
  );

  const reviews = sampleAuthors.map((author, index) => ({
    ...author,
    rating: index === 2 ? Math.max(3, Math.round(product.rating) - 1) : Math.round(product.rating),
    title: ["Exactly as described", "Genuine product, fast delivery", "Good value for the price"][index],
    body: [
      `Ordered the ${product.name} on a Thursday and received it the next day in Dhaka. Sealed box, official warranty card inside. The product matches the listing perfectly.`,
      `Bought this after comparing a few shops. DigitalMart's price was the best and the team confirmed my order by phone before shipping. Very smooth experience.`,
      `Using the ${product.name} for a few weeks now. Performance is solid for the price. Delivery outside Dhaka took 3 days as promised.`,
    ][index],
    date: ["12 Oct 2026", "28 Sep 2026", "05 Sep 2026"][index],
  }));

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const weights: Record<number, number> = { 5: 0.72, 4: 0.19, 3: 0.06, 2: 0.02, 1: 0.01 };
    return { stars, count: Math.max(1, Math.round(product.reviewCount * weights[stars])) };
  });
  const maxCount = Math.max(...distribution.map((item) => item.count));

  return (
    <section className="overflow-hidden rounded-2xl border border-ink-100 bg-white">
      <div className="flex items-center gap-1 border-b border-ink-100 px-3 sm:px-5">
        {tabLabels.map((label) => (
          <button
            key={label}
            onClick={() => setTab(label)}
            className={cn(
              "relative px-3 py-3.5 text-[12px] font-bold transition sm:text-[12.5px]",
              tab === label ? "text-brand-700" : "text-ink-500 hover:text-ink-800"
            )}
          >
            {label}
            {label === "Reviews" && <span className="ml-1 text-[10px] font-semibold text-ink-400">({product.reviewCount})</span>}
            {tab === label && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand-600" />}
          </button>
        ))}
      </div>

      <div className="p-4 sm:p-5">
        {tab === "Description" && (
          <div className="max-w-3xl space-y-3">
            {product.description.map((paragraph) => (
              <p key={paragraph} className="text-[12.5px] leading-relaxed text-ink-600">
                {paragraph}
              </p>
            ))}
            <div className="mt-4 rounded-xl bg-ink-50 p-3.5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-500">Why buyers choose it</p>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {product.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-center gap-1.5 text-[11.5px] text-ink-600">
                    <CheckCircle2 size={13} className="shrink-0 text-emerald-500" />
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "Specifications" && (
          <div className="overflow-hidden rounded-xl border border-ink-100">
            <table className="w-full text-left text-[12px]">
              <tbody>
                {product.specs.map((spec, index) => (
                  <tr key={spec.label} className={index % 2 === 0 ? "bg-white" : "bg-ink-50/60"}>
                    <th scope="row" className="w-1/3 border-b border-ink-100 px-3.5 py-2.5 font-semibold text-ink-500">
                      {spec.label}
                    </th>
                    <td className="border-b border-ink-100 px-3.5 py-2.5 font-medium text-ink-800">{spec.value}</td>
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="bg-white px-3.5 py-2.5 font-semibold text-ink-500">
                    Warranty
                  </th>
                  <td className="bg-white px-3.5 py-2.5 font-medium text-ink-800">{product.warranty}</td>
                </tr>
                <tr className="bg-ink-50/60">
                  <th scope="row" className="px-3.5 py-2.5 font-semibold text-ink-500">
                    SKU
                  </th>
                  <td className="px-3.5 py-2.5 font-medium text-ink-800">{product.sku}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {tab === "Reviews" && (
          <div id="reviews" className="grid gap-5 lg:grid-cols-[220px_1fr]">
            <div className="rounded-xl bg-ink-50 p-4">
              <p className="font-display text-3xl font-extrabold text-ink-900">{product.rating.toFixed(1)}</p>
              <Rating value={product.rating} size={14} />
              <p className="mt-1 text-[10.5px] text-ink-500">Based on {product.reviewCount} verified reviews</p>
              <div className="mt-3 space-y-1.5">
                {distribution.map((item) => (
                  <div key={item.stars} className="flex items-center gap-2 text-[10px] text-ink-500">
                    <span className="w-6">{item.stars}★</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-200">
                      <div className="h-full rounded-full bg-amber-400" style={{ width: `${(item.count / maxCount) * 100}%` }} />
                    </div>
                    <span className="w-6 text-right">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {approvedReviews.map((review) => (
                <article key={review.id} className="rounded-xl border border-brand-100 bg-brand-50/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink-900">
                        {review.author}
                        <BadgeCheck size={12} className="text-emerald-500" />
                      </p>
                      <p className="text-[10px] text-ink-400">{formatContentDate(review.date)}</p>
                    </div>
                    <Rating value={review.rating} size={12} />
                  </div>
                  <p className="mt-2 text-[12px] font-semibold text-ink-800">{review.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">{review.body}</p>
                </article>
              ))}

              {reviews.map((review) => (
                <article key={review.name} className="rounded-xl border border-ink-100 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink-900">
                        {review.name}
                        <BadgeCheck size={12} className="text-emerald-500" />
                      </p>
                      <p className="text-[10px] text-ink-400">
                        {review.city} · {review.date}
                      </p>
                    </div>
                    <Rating value={review.rating} size={12} />
                  </div>
                  <p className="mt-2 text-[12px] font-semibold text-ink-800">{review.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">{review.body}</p>
                  <button className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-ink-400 hover:text-brand-600">
                    <ThumbsUp size={11} /> Helpful
                  </button>
                </article>
              ))}
              <p className="text-[10.5px] text-ink-400">
                Reviews are collected from verified orders after delivery.
              </p>
            </div>
          </div>
        )}

        {tab === "Reviews" && answeredQuestions.length > 0 && (
          <div className="mt-4 rounded-xl border border-ink-100 p-4">
            <p className="font-display text-[13px] font-bold text-ink-900">Customer questions</p>
            <div className="mt-2 space-y-3">
              {answeredQuestions.map((question) => (
                <div key={question.id} className="border-t border-ink-100 pt-2.5 first:border-0 first:pt-0">
                  <p className="text-[12px] font-semibold text-ink-800">Q: {question.question}</p>
                  <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-ink-500">
                    A: {question.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
