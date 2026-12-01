import { after } from "next/server";
import { ApiError, EMAIL_PATTERN, cleanString, jsonError, jsonOk, readJson } from "@/lib/server/http";
import {
  deliverNotification,
  emailQuestionAnswered,
  emailReviewApproved,
  notifyQuestion,
  notifyReview,
} from "@/lib/server/notifications";

const hits = new Map<string, { count: number; resetAt: number }>();

function throttle(key: string) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return;
  }
  entry.count += 1;
  if (entry.count > 20) throw new ApiError(429, "Too many submissions. Please try again later.");
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    throttle(ip);
    const body = await readJson<{
      type?: string;
      productName?: string;
      productSlug?: string;
      author?: string;
      email?: string;
      rating?: number;
      title?: string;
      body?: string;
      question?: string;
      answer?: string;
    }>(request);
    const type = cleanString(body.type, 24);
    const productName = cleanString(body.productName, 160);
    const productSlug = cleanString(body.productSlug, 120);
    const author = cleanString(body.author, 80) || "Guest";
    const emailInput = cleanString(body.email, 160).toLowerCase();
    const email = EMAIL_PATTERN.test(emailInput) ? emailInput : "";
    if (type !== "review" && type !== "question" && type !== "review-approved" && type !== "question-answer") {
      throw new ApiError(400, "Unknown notification type.");
    }
    if (!productName) throw new ApiError(400, "Missing product details.");

    if (type === "review-approved") {
      if (email) {
        after(() =>
          emailReviewApproved({
            email,
            author,
            productName,
            productSlug,
            rating: Math.max(1, Math.min(5, Math.round(Number(body.rating) || 5))),
            title: cleanString(body.title, 160),
          })
        );
      }
      return jsonOk({ queued: true });
    }

    if (type === "question-answer") {
      const answer = cleanString(body.answer, 1500);
      if (email && answer) {
        after(() =>
          emailQuestionAnswered({
            email,
            author,
            productName,
            productSlug,
            question: cleanString(body.question, 1000),
            answer,
          })
        );
      }
      return jsonOk({ queued: true });
    }

    const id =
      type === "review"
        ? await notifyReview({
            productName,
            productSlug,
            author,
            rating: Math.max(1, Math.min(5, Math.round(Number(body.rating) || 5))),
            title: cleanString(body.title, 160),
            body: cleanString(body.body, 1500),
            email,
          })
        : await notifyQuestion({
            productName,
            productSlug,
            author,
            question: cleanString(body.question, 1000),
            email,
          });

    if (id) after(() => deliverNotification(id));
    return jsonOk({ queued: true });
  } catch (error) {
    return jsonError(error);
  }
}
