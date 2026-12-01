"use client";

import { useMemo, useState } from "react";
import { Ban, Check, MessageSquare, Pencil, ShieldAlert, Star, Trash2, X } from "lucide-react";
import { useContent } from "@/components/content-provider";
import type { CommentItem, CommentStatus, CustomerQuestion, ProductReview } from "@/lib/content";
import { AdminCard } from "../ui";
import { cn } from "@/lib/utils";

const TABS: { key: CommentStatus | "all"; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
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
            : status === "rejected"
              ? "bg-red-50 text-red-600"
              : "bg-ink-100 text-ink-500"
      )}
    >
      {status}
    </span>
  );
}

export function CommentsManager() {
  const { mounted, comments } = useContent();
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
          Moderate questions and feedback left against products and pages. Edit the text before publishing, then
          approve or reject — only approved comments appear on the storefront.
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

      <AdminCard title="Comment queue" description="Approve to show publicly, reject to hide it, edit the wording, or delete permanently.">
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1].map((index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((comment) => (
              <CommentCard key={comment.id} comment={comment} />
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

function CommentCard({ comment }: { comment: CommentItem }) {
  const { setCommentStatus, updateComment, deleteComment } = useContent();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    author: comment.author,
    email: comment.email,
    body: comment.body,
    target: comment.target,
  });

  const beginEdit = () => {
    setDraft({ author: comment.author, email: comment.email, body: comment.body, target: comment.target });
    setEditing(true);
  };

  const saveEdit = () => {
    updateComment(comment.id, {
      author: draft.author.trim() || comment.author,
      email: draft.email.trim(),
      body: draft.body.trim() || comment.body,
      target: draft.target.trim() || comment.target,
    });
    setEditing(false);
  };

  return (
    <div className="rounded-xl border border-ink-100 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <MessageSquare size={14} className="text-ink-400" />
        <span className="text-[12.5px] font-bold text-ink-900">{comment.author}</span>
        <span className="text-[10.5px] text-ink-400">{comment.email}</span>
        <span className="ml-auto text-[10px] text-ink-400">{comment.date}</span>
        <StatusBadge status={comment.status} />
      </div>
      {editing ? (
        <div className="mt-2 space-y-1.5 rounded-lg bg-ink-50/70 p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              value={draft.author}
              onChange={(event) => setDraft((previous) => ({ ...previous, author: event.target.value }))}
              placeholder="Author"
              className="field h-8 w-44 py-0 text-[12px]"
            />
            <input
              value={draft.email}
              onChange={(event) => setDraft((previous) => ({ ...previous, email: event.target.value }))}
              placeholder="Email"
              className="field h-8 w-56 py-0 text-[12px]"
            />
            <input
              value={draft.target}
              onChange={(event) => setDraft((previous) => ({ ...previous, target: event.target.value }))}
              placeholder="On (product or page)"
              className="field h-8 min-w-0 flex-1 py-0 text-[12px]"
            />
          </div>
          <textarea
            value={draft.body}
            onChange={(event) => setDraft((previous) => ({ ...previous, body: event.target.value }))}
            rows={3}
            placeholder="Comment text"
            className="field py-2 text-[12px]"
          />
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={saveEdit} className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-[11px] font-bold text-white">
              <Check size={12} /> Save edit
            </button>
            <button type="button" onClick={() => setEditing(false)} className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink-500 ring-1 ring-ink-200">
              <X size={12} /> Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-1.5 whitespace-pre-wrap text-[12px] leading-relaxed text-ink-600">{comment.body}</p>
          <p className="mt-1 text-[10px] text-ink-400">On: {comment.target}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setCommentStatus(comment.id, "approved")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100">
              <Check size={12} /> Approve
            </button>
            <button type="button" onClick={() => setCommentStatus(comment.id, "rejected")} className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-100">
              <Ban size={12} /> Reject
            </button>
            <button type="button" onClick={() => setCommentStatus(comment.id, "spam")} className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100">
              <ShieldAlert size={12} /> Spam
            </button>
            <button type="button" onClick={beginEdit} className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink-500 ring-1 ring-ink-200 hover:text-brand-700">
              <Pencil size={12} /> Edit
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
        </>
      )}
    </div>
  );
}

export function ReviewsManager() {
  const { mounted, reviews } = useContent();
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
          Reviews submitted on product pages land here. Edit, approve, mark spam or delete — only approved reviews show on the storefront.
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
              <ReviewCard key={review.id} review={review} />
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

function ReviewCard({ review }: { review: ProductReview }) {
  const { setReviewStatus, updateReview, deleteReview } = useContent();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    author: review.author,
    rating: review.rating,
    title: review.title,
    body: review.body,
  });

  return (
    <div className="rounded-xl border border-ink-100 bg-white p-3">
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

      {editing ? (
        <div className="mt-2 space-y-1.5 rounded-lg bg-ink-50/70 p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              value={draft.author}
              onChange={(event) => setDraft((previous) => ({ ...previous, author: event.target.value }))}
              placeholder="Author"
              className="field h-8 w-44 py-0 text-[12px]"
            />
            <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={draft.rating === value}
                  aria-label={`${value} star${value > 1 ? "s" : ""}`}
                  onClick={() => setDraft((previous) => ({ ...previous, rating: value }))}
                >
                  <Star size={14} className={value <= draft.rating ? "fill-amber-400 text-amber-400" : "text-ink-300"} />
                </button>
              ))}
            </div>
          </div>
          <input
            value={draft.title}
            onChange={(event) => setDraft((previous) => ({ ...previous, title: event.target.value }))}
            placeholder="Title"
            className="field h-8 py-0 text-[12px]"
          />
          <textarea
            value={draft.body}
            onChange={(event) => setDraft((previous) => ({ ...previous, body: event.target.value }))}
            rows={2}
            placeholder="Review text"
            className="field py-2 text-[12px]"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                updateReview(review.id, {
                  author: draft.author.trim() || review.author,
                  rating: draft.rating,
                  title: draft.title.trim() || review.title,
                  body: draft.body.trim() || review.body,
                });
                setEditing(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-[11px] font-bold text-white"
            >
              <Check size={12} /> Save
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft({ author: review.author, rating: review.rating, title: review.title, body: review.body });
                setEditing(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink-500 ring-1 ring-ink-200"
            >
              <X size={12} /> Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReviewStatus(review.id, "approved")}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <Check size={12} /> Approve
          </button>
          <button
            type="button"
            onClick={() => setReviewStatus(review.id, "pending")}
            className="inline-flex items-center gap-1 rounded-lg bg-ink-50 px-2.5 py-1.5 text-[11px] font-bold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-100"
          >
            <X size={12} /> Unapprove
          </button>
          <button
            type="button"
            onClick={() => setReviewStatus(review.id, "spam")}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100"
          >
            <ShieldAlert size={12} /> Spam
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink-500 ring-1 ring-ink-200 hover:text-brand-700"
          >
            <Pencil size={12} /> Edit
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
      )}
    </div>
  );
}

export function QuestionsManager() {
  const { mounted, questions } = useContent();

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">Content</p>
        <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Customer questions</h1>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
          Customers ask from the product page. Edit, approve, answer or delete — only approved and answered questions show on the storefront.
        </p>
      </div>

      <AdminCard
        title="Question inbox"
        description={`${questions.filter((question) => !question.answered).length} unanswered · ${questions.filter((question) => question.approved === false).length} awaiting approval`}
      >
        {!mounted ? (
          <div className="space-y-2">
            {[0, 1].map((index) => (
              <div key={index} className="h-28 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {questions.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))}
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

function QuestionCard({ question }: { question: CustomerQuestion }) {
  const { answerQuestion, updateQuestion, deleteQuestion } = useContent();
  const approved = question.approved !== false;
  const [answer, setAnswer] = useState(question.answer);
  const [editing, setEditing] = useState(false);
  const [questionText, setQuestionText] = useState(question.question);
  const [author, setAuthor] = useState(question.author);

  return (
    <div className="rounded-xl border border-ink-100 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        {editing ? (
          <input
            value={questionText}
            onChange={(event) => setQuestionText(event.target.value)}
            className="field h-8 min-w-0 flex-1 py-0 text-[12px]"
            placeholder="Question"
          />
        ) : (
          <span className="text-[12.5px] font-bold text-ink-900">{question.question}</span>
        )}
        <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase", question.answered ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-700")}>
          {question.answered ? "Answered" : "Open"}
        </span>
        <span className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase", approved ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>
          {approved ? "Approved" : "Not approved"}
        </span>
        <span className="ml-auto text-[10px] text-ink-400">{question.date}</span>
      </div>
      <p className="mt-1 text-[10px] text-ink-400">
        {editing ? (
          <input
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            className="field mt-0.5 h-7 w-40 py-0 text-[11px]"
            placeholder="Author"
          />
        ) : (
          <>
            {question.author} · {question.productName}
          </>
        )}
      </p>
      <div className="mt-2 flex flex-col gap-1.5 sm:flex-row">
        <textarea
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          rows={2}
          placeholder="Type the reply shown to customers…"
          className="field min-w-0 flex-1 py-2 text-[12px]"
        />
        <div className="flex flex-wrap items-start gap-1.5">
          <button
            type="button"
            onClick={() => answerQuestion(question.id, answer)}
            className="rounded-lg bg-brand-700 px-3 py-2 text-[11px] font-bold text-white"
          >
            Save answer
          </button>
          <button
            type="button"
            onClick={() => updateQuestion(question.id, { approved: !approved })}
            className={cn(
              "rounded-lg px-3 py-2 text-[11px] font-bold",
              approved ? "bg-white text-ink-500 ring-1 ring-ink-200" : "bg-emerald-50 text-emerald-700"
            )}
          >
            {approved ? "Unapprove" : "Approve"}
          </button>
          {editing ? (
            <>
              <button
                type="button"
                onClick={() => {
                  updateQuestion(question.id, {
                    question: questionText.trim() || question.question,
                    author: author.trim() || question.author,
                  });
                  setEditing(false);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg bg-white text-emerald-600 ring-1 ring-ink-200"
                aria-label="Save question edit"
              >
                <Check size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuestionText(question.question);
                  setAuthor(question.author);
                  setEditing(false);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg bg-white text-ink-500 ring-1 ring-ink-200"
                aria-label="Cancel edit"
              >
                <X size={13} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="Edit question"
              className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 ring-1 ring-ink-200 hover:text-brand-700"
            >
              <Pencil size={13} />
            </button>
          )}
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
}
