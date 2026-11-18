import Link from "next/link";
import { ArrowLeft, Compass, LifeBuoy } from "lucide-react";
import { SearchBox } from "@/components/search-box";
import { categories, bestSellers } from "@/lib/data";
import { ProductCard } from "@/components/product-card";

export default function NotFound() {
  return (
    <div className="container-page py-12">
      <div className="surface mx-auto max-w-3xl p-8 text-center sm:p-12">
        <p className="font-display text-[64px] font-extrabold leading-none tracking-tight text-brand-100 sm:text-[88px]">
          404
        </p>
        <span className="mx-auto mt-2 grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
          <Compass size={22} />
        </span>
        <h1 className="mt-4 font-display text-[24px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">
          This page has been unplugged
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-ink-500">
          The page you were looking for does not exist, was moved, or the product is no longer in the
          catalogue. Try searching for what you need.
        </p>

        <div className="mx-auto mt-5 max-w-md text-left">
          <SearchBox />
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn btn-primary">
            <ArrowLeft size={15} /> Back to home
          </Link>
          <Link href="/products" className="btn btn-ghost">
            Browse all products
          </Link>
          <Link href="/contact" className="btn btn-ghost">
            <LifeBuoy size={15} /> Get help
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-1.5">
          {categories.slice(0, 8).map((category) => (
            <Link
              key={category.slug}
              href={`/category/${category.slug}`}
              className="rounded-full border border-ink-200 bg-white px-2.5 py-1 text-[11px] font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 font-display text-[18px] font-bold text-ink-900">Popular right now</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {bestSellers.slice(0, 4).map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
