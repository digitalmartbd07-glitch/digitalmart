import { ProductCard } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import type { HeadingStyle } from "@/lib/content";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ProductSection({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
  products,
  heading,
  className,
  eagerCount = 0,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  products: Product[];
  heading?: HeadingStyle;
  className?: string;
  eagerCount?: number;
}) {
  return (
    <section className={className}>
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
        href={href}
        linkLabel={linkLabel}
        align={heading?.align ?? "left"}
        color={heading?.color}
        underline={heading?.underline}
        fontSize={heading?.fontSize}
      />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {products.map((product, index) => (
          <div key={product.id} className="dm-tile-in" style={{ animationDelay: `${Math.min(index, 9) * 40}ms` }}>
            <ProductCard product={product} className="h-full" priority={index < eagerCount} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function TrustStrip({ className }: { className?: string }) {
  const items = [
    { title: "Nationwide delivery", text: "All 64 districts", emoji: "🚚" },
    { title: "100% genuine", text: "Official warranty", emoji: "🛡️" },
    { title: "COD & mobile pay", text: "bKash · Nagad · Rocket", emoji: "💳" },
    { title: "Easy returns", text: "7-day return window", emoji: "↩️" },
  ];

  return (
    <div
      className={cn(
        "grid grid-cols-2 divide-ink-100 overflow-hidden rounded-2xl border border-ink-100 bg-white sm:grid-cols-4 sm:divide-x",
        className
      )}
    >
      {items.map((item) => (
        <div key={item.title} className="flex items-center gap-3 px-4 py-3.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-[16px]">
            {item.emoji}
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-bold text-ink-900">{item.title}</p>
            <p className="truncate text-[10.5px] text-ink-400">{item.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
