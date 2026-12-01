"use client";

import Link from "next/link";
import { useCatalog } from "@/components/catalog-provider";
import { iconFor } from "@/lib/category-icons";
import type { CatalogCategory } from "@/lib/catalog";
import { CATEGORY_DEVICE_OPTIONS, type CategoryDevice } from "@/lib/content";
import { cn } from "@/lib/utils";

const DEVICE_HIDE_CLASS: Record<CategoryDevice, string> = {
  desktop: "fc-off-desktop",
  notebook: "fc-off-notebook",
  tablet: "fc-off-tablet",
  mobile: "fc-off-mobile",
};

type Tile = { key: string; name: string; href: string; Icon: ReturnType<typeof iconFor>; off: string };

export function CategoryTiles({
  slugs,
  devices,
}: {
  slugs?: string[];
  devices?: Record<string, CategoryDevice[]>;
}) {
  const { categories } = useCatalog();

  if (categories.length === 0) {
    return (
      <div className="dm-category-tiles" aria-hidden>
        {Array.from({ length: 16 }).map((_, index) => (
          <div key={index} className="dm-cat-tile" />
        ))}
      </div>
    );
  }

  const byId = new Map(categories.map((category) => [category.id, category]));
  const bySlug = new Map(categories.map((category) => [category.slug, category]));

  const hrefFor = (category: CatalogCategory) => {
    const parent = category.parentId ? byId.get(category.parentId) : undefined;
    const grand = parent?.parentId ? byId.get(parent.parentId) : undefined;
    if (parent && grand) return `/category/${grand.slug}?sub=${parent.slug}&child=${category.slug}`;
    if (parent) return `/category/${parent.slug}?sub=${category.slug}`;
    return `/category/${category.slug}`;
  };

  const mains = categories.filter((category) => !category.parentId && category.visible);
  const chosen = (slugs ?? []).filter((slug, index, list) => slug && list.indexOf(slug) === index).slice(0, 16);
  const picked = chosen
    .map((slug) => bySlug.get(slug))
    .filter((category): category is CatalogCategory => Boolean(category && category.visible));
  const list = (picked.length > 0 ? picked : mains).slice(0, 16);

  const tiles: Tile[] = list.map((category) => {
    const allowed = devices?.[category.slug];
    const off = allowed
      ? CATEGORY_DEVICE_OPTIONS.filter((option) => !allowed.includes(option.value))
          .map((option) => DEVICE_HIDE_CLASS[option.value])
          .join(" ")
      : "";
    return {
      key: category.id,
      name: category.name,
      href: hrefFor(category),
      Icon: iconFor(category.name, category.slug),
      off,
    };
  });

  if (tiles.length === 0) return null;

  return (
    <div className="dm-category-tiles">
      {tiles.map(({ key, name, href, Icon, off }) => (
        <Link
          key={key}
          href={href}
          className={cn("dm-cat-tile", off)}
        >
          <span className="grid place-items-center overflow-hidden p-1">
            <Icon
              strokeWidth={1.7}
              className="dm-cat-icon h-6 w-6 shrink-0 text-[#ef4a23] sm:h-7 sm:w-7"
            />
          </span>
          <span className="dm-cat-name mt-2.5 text-[12px] font-semibold leading-[1.35] text-[#24313d] sm:text-[13px]">
            {name}
          </span>
        </Link>
      ))}
    </div>
  );
}
