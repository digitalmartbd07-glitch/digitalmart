import Link from "next/link";

export function ProductBanner({
  image,
  link,
  opacity = 100,
}: {
  image: string | null;
  link?: string;
  opacity?: number;
}) {
  if (!image) return null;

  const banner = (
    // eslint-disable-next-line @next/next/no-img-element -- admin-supplied banner (URL or uploaded data URL)
    <img
      src={image}
      alt="Store offer banner"
      loading="lazy"
      style={opacity < 100 ? { opacity: Math.max(0, opacity) / 100 } : undefined}
      className="max-h-full w-full object-contain"
    />
  );

  return (
    <div className="mt-5 flex h-[140px] items-center justify-center overflow-hidden rounded-[6px] border border-[#e5e5e5] bg-white p-2 sm:h-[170px]">
      {link ? (
        <Link href={link} className="flex h-full w-full items-center justify-center transition-opacity hover:opacity-90">
          {banner}
        </Link>
      ) : (
        banner
      )}
    </div>
  );
}
