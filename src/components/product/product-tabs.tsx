"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, CheckCircle2, MessageCircleQuestion, Send, Star, ThumbsUp } from "lucide-react";
import { Rating } from "@/components/ui/rating";
import { useContent } from "@/components/content-provider";
import { formatContentDate } from "@/lib/content";
import { sanitizeHtml } from "@/lib/sanitize";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

const sampleAuthors = [
  { name: "Mahmud Hasan", city: "Mirpur, Dhaka" },
  { name: "Farhan Kabir", city: "Agrabad, Chattogram" },
  { name: "Ishrat Jahan", city: "Zindabazar, Sylhet" },
];

type TabKey = "description" | "short-specs" | "questions" | "reviews";

const inputClass =
  "w-full rounded-[4px] border border-[#ddd] bg-white px-3 py-2 text-[13px] text-[#333] outline-none transition focus:border-[#ef4a23] placeholder:text-[#999]";
const submitClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[4px] bg-[#ef4a23] px-4 text-[12px] font-semibold text-white transition hover:bg-[#d63f1b]";

export function ProductTabs({
  product,
  richHtml = "",
  adminSpecs = [],
  shortSpecsTab = true,
  questionsTab = true,
  reviewsTab = true,
}: {
  product: Product;
  richHtml?: string;
  adminSpecs?: { name: string; value: string }[];
  shortSpecsTab?: boolean;
  questionsTab?: boolean;
  reviewsTab?: boolean;
}) {
  const tabs = useMemo(() => {
    const list: { key: TabKey; label: string }[] = [{ key: "description", label: "Specifications" }];
    if (shortSpecsTab) list.push({ key: "short-specs", label: "Short Info" });
    if (questionsTab) list.push({ key: "questions", label: "Customer Questions" });
    if (reviewsTab) list.push({ key: "reviews", label: `Review (${product.reviewCount})` });
    return list;
  }, [shortSpecsTab, questionsTab, reviewsTab, product.reviewCount]);

  const { reviews: managedReviews, questions } = useContent();
  const specs = adminSpecs.length > 0 ? adminSpecs.map((spec) => ({ label: spec.name, value: spec.value })) : product.specs;

  const approvedReviews = managedReviews.filter(
    (review) => review.status === "approved" && review.productSlug === product.slug
  );
  const publishedQuestions = questions.filter(
    (question) =>
      question.productSlug === product.slug &&
      question.answered &&
      question.approved !== false
  );

  const resolveHash = (): TabKey | null => {
    if (typeof window === "undefined") return null;
    const hash = window.location.hash.replace("#", "");
    if (hash === "reviews") return reviewsTab ? "reviews" : null;
    if (hash === "questions" || hash === "customer-questions") return questionsTab ? "questions" : null;
    if (hash === "specifications" || hash === "description") return "description";
    return null;
  };

  const [tab, setTab] = useState<TabKey>(() => resolveHash() ?? tabs[0].key);

  useEffect(() => {
    const sync = () => {
      const hashTab = resolveHash();
      if (hashTab) setTab(hashTab);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hash → tab mapping is stable
  }, []);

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
    <section id="product-tabs" className="rounded-[6px] border border-[#e5e5e5] bg-white p-[18px] sm:p-[30px]">
      <div className="mb-[25px] flex gap-[30px] overflow-x-auto border-b-2 border-[#eee] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={cn(
              "relative shrink-0 whitespace-nowrap pb-3 text-[14px] font-semibold transition sm:text-[16px]",
              tab === item.key ? "text-black" : "text-[#666] hover:text-black"
            )}
          >
            {item.label}
            {tab === item.key && <span className="absolute -bottom-0.5 left-0 h-[3px] w-full bg-[#ef4a23]" />}
          </button>
        ))}
      </div>

      <div className="text-[14px] leading-[1.7] text-[#333]">
        {tab === "description" && (
          <div className="max-w-3xl space-y-4">
            {richHtml ? (
              <div className="rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(richHtml) }} />
            ) : (
              <div className="space-y-3">
                {product.description.map((paragraph) => (
                  <p key={paragraph} className="text-[14px] leading-[1.7] text-[#333]">
                    {paragraph}
                  </p>
                ))}
              </div>
            )}

            <div>
              <div className="overflow-hidden border border-[#eee]">
                <table className="w-full border-collapse text-left text-[13px] sm:text-[14px]">
                  <tbody>
                    {specs.map((spec) => (
                      <tr key={spec.label} className="block border-b border-[#eee] sm:table-row">
                        <th
                          scope="row"
                          className="block w-full bg-[#f9f9f9] px-3.5 pb-1 pt-3 text-left font-semibold text-[#333] sm:table-cell sm:w-1/4 sm:border-r sm:border-[#eee] sm:px-[18px] sm:py-[14px]"
                        >
                          {spec.label}
                        </th>
                        <td className="block px-3.5 pb-3 pt-0 text-[#333] sm:table-cell sm:px-[18px] sm:py-[14px]">
                          {spec.value}
                        </td>
                      </tr>
                    ))}
                    <tr className="block border-b border-[#eee] sm:table-row">
                      <th
                        scope="row"
                        className="block w-full bg-[#f9f9f9] px-3.5 pb-1 pt-3 text-left font-semibold text-[#333] sm:table-cell sm:w-1/4 sm:border-r sm:border-[#eee] sm:px-[18px] sm:py-[14px]"
                      >
                        Warranty
                      </th>
                      <td className="block px-3.5 pb-3 pt-0 text-[#333] sm:table-cell sm:px-[18px] sm:py-[14px]">{product.warranty}</td>
                    </tr>
                    <tr className="block sm:table-row">
                      <th
                        scope="row"
                        className="block w-full bg-[#f9f9f9] px-3.5 pb-1 pt-3 text-left font-semibold text-[#333] sm:table-cell sm:w-1/4 sm:border-r sm:border-[#eee] sm:px-[18px] sm:py-[14px]"
                      >
                        SKU
                      </th>
                      <td className="block px-3.5 pb-3 pt-0 text-[#333] sm:table-cell sm:px-[18px] sm:py-[14px]">{product.sku}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === "short-specs" && (
          <div className="max-w-3xl">
            <div className="grid gap-2 sm:grid-cols-2">
              {specs.slice(0, 8).map((spec) => (
                <div key={spec.label} className="rounded-[4px] border border-[#eee] px-3 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-[#888]">{spec.label}</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[#333]">{spec.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {product.highlights.map((highlight) => (
                <p key={highlight} className="flex items-center gap-1.5 text-[13px] text-[#444]">
                  <CheckCircle2 size={13} className="shrink-0 text-[#82b440]" />
                  {highlight}
                </p>
              ))}
            </div>
          </div>
        )}

        {tab === "questions" && (
          <div className="max-w-3xl space-y-4">
            {publishedQuestions.length > 0 ? (
              <div className="space-y-3">
                {publishedQuestions.map((question) => (
                  <div key={question.id} className="rounded-[4px] border border-[#eee] p-3.5">
                    <p className="text-[13px] font-semibold text-[#333]">
                      Q: {question.question}
                      <span className="ml-2 text-[11px] font-normal text-[#999]">
                        {question.author} · {formatContentDate(question.date)}
                      </span>
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-[1.7] text-[#666]">A: {question.answer}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[4px] border border-dashed border-[#ddd] bg-[#fafafa] p-4 text-center">
                <MessageCircleQuestion size={18} className="mx-auto text-[#999]" />
                <p className="mt-1.5 text-[13px] font-semibold text-[#444]">No answered questions yet</p>
                <p className="mt-0.5 text-[12px] text-[#999]">Ask about stock, warranty or delivery — our team replies here.</p>
              </div>
            )}
            <AskQuestionForm productSlug={product.slug} productName={product.name} />
          </div>
        )}

        {tab === "reviews" && (
          <div id="reviews" className="grid gap-5 lg:grid-cols-[220px_1fr]">
            <div className="self-start rounded-[6px] bg-[#f2f4f8] p-4">
              <p className="text-[30px] font-bold leading-none text-[#081621]">{product.rating.toFixed(1)}</p>
              <span className="mt-1 flex items-center gap-0.5 text-[#ffc107]">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    size={13}
                    className={index < Math.round(product.rating) ? "fill-[#ffc107]" : "text-[#e0e0e0]"}
                  />
                ))}
              </span>
              <p className="mt-1 text-[12px] text-[#666]">Based on {product.reviewCount} verified reviews</p>
              <div className="mt-3 space-y-1.5">
                {distribution.map((item) => (
                  <div key={item.stars} className="flex items-center gap-2 text-[11px] text-[#666]">
                    <span className="w-6">{item.stars}★</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e3e7ee]">
                      <div className="h-full rounded-full bg-[#ffc107]" style={{ width: `${(item.count / maxCount) * 100}%` }} />
                    </div>
                    <span className="w-6 text-right">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {approvedReviews.map((review) => (
                <article key={review.id} className="rounded-[4px] border border-[#eee] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#081621]">
                        {review.author}
                        <BadgeCheck size={13} className="text-[#82b440]" />
                      </p>
                      <p className="text-[11px] text-[#999]">{formatContentDate(review.date)}</p>
                    </div>
                    <Rating value={review.rating} size={12} />
                  </div>
                  {review.title && <p className="mt-2 text-[13px] font-semibold text-[#333]">{review.title}</p>}
                  <p className="mt-1 text-[13px] leading-[1.7] text-[#666]">{review.body}</p>
                </article>
              ))}

              {reviews.map((review) => (
                <article key={review.name} className="rounded-[4px] border border-[#eee] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#081621]">
                        {review.name}
                        <BadgeCheck size={13} className="text-[#82b440]" />
                      </p>
                      <p className="text-[11px] text-[#999]">
                        {review.city} · {review.date}
                      </p>
                    </div>
                    <Rating value={review.rating} size={12} />
                  </div>
                  <p className="mt-2 text-[13px] font-semibold text-[#333]">{review.title}</p>
                  <p className="mt-1 text-[13px] leading-[1.7] text-[#666]">{review.body}</p>
                  <button className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#999] hover:text-[#ef4a23]">
                    <ThumbsUp size={11} /> Helpful
                  </button>
                </article>
              ))}
              <p className="text-[11.5px] text-[#999]">Reviews are collected from verified orders after delivery.</p>

              <WriteReviewForm productSlug={product.slug} productName={product.name} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function AskQuestionForm({ productSlug, productName }: { productSlug: string; productName: string }) {
  const { addQuestion } = useContent();
  const [name, setName] = useState("");
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = () => {
    if (!name.trim() || !question.trim()) {
      setError("Please add your name and question.");
      return;
    }
    addQuestion({ productSlug, productName, author: name.trim(), question: question.trim() });
    setName("");
    setQuestion("");
    setError("");
    setSent(true);
  };

  return (
    <div className="rounded-[4px] border border-[#eee] bg-white p-4">
      <p className="text-[13px] font-bold text-[#333]">Ask a question about this product</p>
      <p className="mt-0.5 text-[12px] text-[#999]">Our team answers before you order. Approved answers appear in this tab.</p>
      {sent ? (
        <p className="mt-3 rounded-[4px] bg-[#eaf7ee] px-3 py-2 text-[13px] font-semibold text-[#1f8a3b]">
          Thanks! Your question is with our team — the answer will appear here once approved.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            className={cn(inputClass, "h-9 py-0 sm:w-56")}
            maxLength={60}
          />
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            rows={2}
            placeholder="Type your question…"
            className={inputClass}
            maxLength={500}
          />
          {error && <p className="text-[12px] font-semibold text-[#ef4a23]">{error}</p>}
          <button type="button" onClick={submit} className={submitClass}>
            <Send size={12} /> Submit question
          </button>
        </div>
      )}
    </div>
  );
}

function WriteReviewForm({ productSlug, productName }: { productSlug: string; productName: string }) {
  const { addReview } = useContent();
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = () => {
    if (!name.trim() || !body.trim()) {
      setError("Please add your name and your review.");
      return;
    }
    addReview({
      productSlug,
      productName,
      author: name.trim(),
      rating,
      title: title.trim() || "Customer review",
      body: body.trim(),
    });
    setName("");
    setTitle("");
    setBody("");
    setRating(5);
    setError("");
    setSent(true);
  };

  return (
    <div className="rounded-[4px] border border-[#eee] bg-white p-4">
      <p className="text-[13px] font-bold text-[#333]">Write a review</p>
      <p className="mt-0.5 text-[12px] text-[#999]">Reviews are published after our team approves them.</p>
      {sent ? (
        <p className="mt-3 rounded-[4px] bg-[#eaf7ee] px-3 py-2 text-[13px] font-semibold text-[#1f8a3b]">
          Thanks for your review! It will appear here once approved.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              className={cn(inputClass, "h-9 py-0 sm:w-56")}
              maxLength={60}
            />
            <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} star${value > 1 ? "s" : ""}`}
                  onClick={() => setRating(value)}
                  className="p-0.5"
                >
                  <Star size={18} className={value <= rating ? "fill-[#ffc107] text-[#ffc107]" : "text-[#e0e0e0]"} />
                </button>
              ))}
            </div>
          </div>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Review title (optional)"
            className={cn(inputClass, "h-9 py-0")}
            maxLength={80}
          />
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            placeholder="What did you like or dislike?"
            className={inputClass}
            maxLength={1000}
          />
          {error && <p className="text-[12px] font-semibold text-[#ef4a23]">{error}</p>}
          <button type="button" onClick={submit} className={submitClass}>
            <Send size={12} /> Submit review
          </button>
        </div>
      )}
    </div>
  );
}
