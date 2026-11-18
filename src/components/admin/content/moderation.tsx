"use client";

import { useMemo, useState } from "react";
import { Check, MessageSquare, ShieldAlert, Star, Trash2 } from "lucide-react";
import { useContent } from "@/components/content-provider";
import type { CommentStatus } from "@/lib/content";
import { AdminCard } from "../ui";
import { cn } from "@/lib/utils";

const TABS: { key: CommentStatus | "all"; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "spam", label: "Spam" },
  { key: "all", label: "All" },
];

function StatusBadge({ status }: { status: CommentStatus }) {
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase",
        status === "approved"
          ? "bg-emerald-50 text-emerald-600"
          : status === "pending"
            ? "bg-amber-50 text-amber-700"
            : "bg-red-50 text-red-600"
      )}
    >
      {status}
    </span>
  );
}

export function CommentsManager() {
  const { mounted, comments, setCommentStatus, deleteComment } = useContent();
  const [tab, setTab] = useState<CommentStatus | "all">("pending");
  const filtered = useMemo(
    () => (tab === "all" ? comments : comments.filter((comment) => comment.status === tab)),
    [comments, tab]
  );

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
        <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Comments</h1>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
          Moderate questions and feedback left against products and pages.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((item) => {
          const count = item.key === "all" ? comments.length : comments.filter((comment) => comment.status === item.key).length;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold transition",
                tab === item.key ? "border-brand-300 bg-brand-50 text-brand-800" : "border-ink-200 bg-white text-ink-600 hover:border-ink-300"
              )}
            >
              {item.label} ({count})
            </button>
          );
        })}
      </div>

      <AdminCard title="Comment queue" description="Approve to show publicly, mark spam, or delete permanently.">
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1].map((index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((comment) => (
              <div key={comment.id} className="rounded-xl border border-ink-100 bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <MessageSquare size={14} className="text-ink-400" />
                  <span className="text-[12.5px] font-bold text-ink-900">{comment.author}</span>
                  <span className="text-[10.5px] text-ink-400">{comment.email}</span>
                  <span className="ml-auto text-[10px] text-ink-400">{comment.date}</span>
                  <StatusBadge status={comment.status} />
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-600">{comment.body}</p>
                <p className="mt-1 text-[10px] text-ink-400">On: {comment.target}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setCommentStatus(comment.id, "approved")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100">
                    <Check size={12} /> Approve
                  </button>
                  <button type="button" onClick={() => setCommentStatus(comment.id, "spam")} className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100">
                    <ShieldAlert size={12} /> Spam
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete the comment from ${comment.author}?`)) deleteComment(comment.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink-500 ring-1 ring-ink-200 hover:text-red-600"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500">
                Nothing in this queue.
              </p>
            )}
          </div>
        )}
      </AdminCard>
    </div>
  );
}

export function ReviewsManager() {
  const { mounted, reviews, setReviewStatus, deleteReview } = useContent();
  const [tab, setTab] = useState<CommentStatus | "all">("pending");
  const filtered = useMemo(
    () => (tab === "all" ? reviews : reviews.filter((review) => review.status === tab)),
    [reviews, tab]
  );

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
        <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Product reviews</h1>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
          Approve customer ratings before they count towards the store&apos;s social proof.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((item) => {
          const count = item.key === "all" ? reviews.length : reviews.filter((review) => review.status === item.key).length;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold transition",
                tab === item.key ? "border-brand-300 bg-brand-50 text-brand-800" : "border-ink-200 bg-white text-ink-600 hover:border-ink-300"
              )}
            >
              {item.label} ({count})
            </button>
          );
        })}
      </div>

      <AdminCard title="Review queue" description="Ratings, titles and product names from customers.">
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1].map((index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((review) => (
              <div key={review.id} className="rounded-xl border border-ink-100 bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={index} size={12} className={index < review.rating ? "fill-current" : "text-ink-200"} />
                    ))}
                  </span>
                  <span className="text-[12.5px] font-bold text-ink-900">{review.title}</span>
                  <span className="ml-auto text-[10px] text-ink-400">{review.date}</span>
                  <StatusBadge status={review.status} />
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-600">{review.body}</p>
                <p className="mt-1 text-[10px] text-ink-400">
                  {review.author} · {review.productName || "General store review"}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setReviewStatus(review.id, "approved")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100">
                    <Check size={12} /> Approve
                  </button>
                  <button type="button" onClick={() => setReviewStatus(review.id, "spam")} className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100">
                    <ShieldAlert size={12} /> Spam
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete the review by ${review.author}?`)) deleteReview(review.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink-500 ring-1 ring-ink-200 hover:text-red-600"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500">
                Nothing in this queue.
              </p>
            )}
          </div>
        )}
      </AdminCard>
    </div>
  );
}

export function QuestionsManager() {
  const { mounted, questions, answerQuestion, deleteQuestion } = useContent();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
        <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Customer questions</h1>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
          Answer pre-sale questions against a product. Answered questions are marked resolved.
        </p>
      </div>

      <AdminCard title="Question inbox" description={`${questions.filter((question) => !question.answered).length} unanswered`}>
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1].map((index) => (
              <div key={index} className="h-28 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {questions.map((question) => {
              const value = drafts[question.id] ?? question.answer;
              return (
                <div key={question.id} className="rounded-xl border border-ink-100 bg-white p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12.5px] font-bold text-ink-900">{question.question}</span>
                    <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase", question.answered ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-700")}>
                      {question.answered ? "Answered" : "Open"}
                    </span>
                    <span className="ml-auto text-[10px] text-ink-400">{question.date}</span>
                  </div>
                  <p className="mt-1 text-[10px] text-ink-400">
                    {question.author} · {question.productName}
                  </p>
                  <div className="mt-2 flex flex-col gap-1.5 sm:flex-row">
                    <textarea
                      value={value}
                      onChange={(event) => setDrafts((previous) => ({ ...previous, [question.id]: event.target.value }))}
                      rows={2}
                      placeholder="Type the reply shown to customers…"
                      className="field min-w-0 flex-1 py-2 text-[12px]"
                    />
                    <div className="flex items-start gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          answerQuestion(question.id, value);
                          setDrafts((previous) => {
                            const next = { ...previous };
                            delete next[question.id];
                            return next;
                          });
                        }}
                        className="rounded-lg bg-brand-700 px-3 py-2 text-[11px] font-bold text-white"
                      >
                        Save answer
                      </button>
                      <button
                        type="button"
                        aria-label="Delete question"
                        onClick={() => {
                          if (window.confirm("Delete this customer question?")) deleteQuestion(question.id);
                        }}
                        className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {questions.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-[12px] text-ink-500">
                No customer questions yet.
              </p>
            )}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
