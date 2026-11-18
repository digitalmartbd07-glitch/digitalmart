import { BadgeCheck, Quote } from "lucide-react";
import { testimonials } from "@/lib/data";
import { Rating } from "@/components/ui/rating";
import { SectionHeading } from "@/components/section-heading";

const avatars = [
  "from-brand-500 to-indigo-700",
  "from-flame-500 to-flame-600",
  "from-sky-500 to-brand-800",
  "from-indigo-400 to-brand-700",
];

export function Reviews() {
  return (
    <section>
      <SectionHeading
        eyebrow="Customer stories"
        title="Loved by buyers across Bangladesh"
        description="Real reviews from customers who ordered with cash on delivery and received genuine products."
        href="/products"
        linkLabel="Shop best sellers"
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {testimonials.map((review, index) => (
          <article
            key={review.id}
            className="relative flex flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-[0_1px_2px_rgba(11,18,36,0.04)] transition hover:-translate-y-0.5 hover:shadow-card"
          >
            <Quote size={26} className="absolute right-4 top-4 text-ink-100" />
            <Rating value={review.rating} size={13} />
            <h3 className="mt-2 text-[13px] font-bold leading-snug text-ink-900">{review.title}</h3>
            <p className="mt-1.5 line-clamp-4 text-[11.5px] leading-relaxed text-ink-500">{review.body}</p>

            <div className="mt-auto flex items-center gap-2.5 border-t border-ink-50 pt-3.5">
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br ${avatars[index % avatars.length]} text-[12px] font-bold text-white`}
              >
                {review.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-[11.5px] font-bold text-ink-900">
                  {review.name}
                  {review.verified && <BadgeCheck size={12} className="text-emerald-500" />}
                </p>
                <p className="truncate text-[10px] text-ink-400">
                  {review.city} · {review.product}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
